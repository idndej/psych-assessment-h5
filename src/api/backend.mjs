import { ApiError, createRequest } from './client.mjs'

const reportStates = { 0: 'PENDING', 1: 'READY', 2: 'FAILED' }

function invalidResponse() {
  return new ApiError(200, 'INVALID_RESPONSE')
}

function requireObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalidResponse()
  return value
}

function requireArray(value) {
  if (!Array.isArray(value)) throw invalidResponse()
  return value
}

function localTime(value) {
  return typeof value === 'string' && /^\d{4}-\d\d-\d\d[ T]\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(value)
    ? `${value.replace(' ', 'T')}+08:00` : value
}

function mapActivity(row, now) {
  const activity = requireObject(row)
  if (activity.id == null) throw invalidResponse()
  const startsAt = localTime(activity.startTime)
  const endsAt = localTime(activity.endTime)
  const start = Date.parse(startsAt)
  const end = Date.parse(endsAt)
  const statusCode = Number(activity.status)
  let status = 'UNKNOWN'
  if (statusCode === 2) status = 'CLOSED'
  else if (statusCode === 1) {
    status = !Number.isFinite(start) || !Number.isFinite(end) || start >= end ? 'UNKNOWN'
      : now < start ? 'UPCOMING' : now >= end ? 'ENDED' : 'OPEN'
  }
  const submissionId = activity.recordId == null ? null : String(activity.recordId)
  const canSubmit = status === 'OPEN' && activity.canSubmit === true
    && activity.eligible !== false && !activity.submitted && !submissionId
  return {
    id: String(activity.id), title: activity.title, description: activity.description,
    status, startsAt, endsAt, canSubmit, submissionId,
  }
}

function recordId(value) {
  if (typeof value === 'number' || typeof value === 'string') {
    const normalized = String(value).trim()
    return normalized && normalized !== '0' ? normalized : null
  }
  if (value?.recordId != null) return recordId(value.recordId)
  if (value?.id != null) return recordId(value.id)
  return null
}

function integerValue(value) {
  if (typeof value === 'number') return Number.isInteger(value) ? value : null
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const number = Number(value)
    return Number.isSafeInteger(number) ? number : null
  }
  return null
}

export function createBackendApi(transport, session, { now = () => Date.now() } = {}) {
  const request = createRequest(transport, session)

  async function activities() {
    const rows = requireArray(await request('GET', '/app/activities'))
    const currentTime = Number(now())
    return rows.map(row => mapActivity(row, currentTime))
  }

  async function me() {
    const profile = requireObject(await request('GET', '/app/user/profile'))
    if (profile.id == null || typeof profile.name !== 'string') throw invalidResponse()
    return { id: String(profile.id), displayName: profile.name, groupName: profile.dept ?? '' }
  }

  async function submissions() {
    const rows = requireArray(await request('GET', '/app/records'))
    return rows.map(row => {
      const record = requireObject(row)
      if (record.recordId == null || record.activityId == null) throw invalidResponse()
      return {
        id: String(record.recordId),
        activityId: String(record.activityId),
        activityTitle: typeof record.activityTitle === 'string' ? record.activityTitle : '个人评估报告',
        submittedAt: localTime(record.submitTime),
        reportStatus: reportStates[record.reportStatus] ?? 'UNKNOWN',
      }
    })
  }

  return {
    async login(credentials) {
      try { return await request('POST', '/auth/login', credentials, false) }
      catch (error) {
        if ([400, 401].includes(error.status)) throw new ApiError(error.status, 'INVALID_CREDENTIALS')
        throw error
      }
    },
    me,
    activities,
    submissions,
    async updateMe({ displayName } = {}) {
      const name = typeof displayName === 'string' ? displayName.trim() : ''
      if (!name || name.length > 30) throw new ApiError(400, 'INVALID_PROFILE')
      await request('PUT', '/app/user/profile', { name })
      return me()
    },
    async activity(id) {
      const activity = (await activities()).find(item => item.id === String(id))
      if (!activity) throw new ApiError(404, 'NOT_FOUND')
      if (!activity.canSubmit) return { ...activity, questionnaire: null }
      const form = requireObject(await request('GET', `/app/activities/${encodeURIComponent(id)}/questionnaire`))
      if (form.questionnaireVersionId == null) throw invalidResponse()
      const questions = requireArray(form.questions)
      if (!questions.length) throw invalidResponse()
      return {
        ...activity,
        questionnaire: {
          versionId: String(form.questionnaireVersionId),
          questions: questions.map(question => {
            const item = requireObject(question)
            if (item.id == null || typeof item.title !== 'string') throw invalidResponse()
            const options = requireArray(item.options)
            if (!options.length) throw invalidResponse()
            return {
              id: String(item.id), title: item.title, type: 'SINGLE',
              options: options.map((option, index) => {
                const choice = requireObject(option)
                const label = choice.text || choice.label
                if (typeof label !== 'string' || !label) throw invalidResponse()
                return { id: String(index), label }
              }),
            }
          }),
        },
      }
    },
    async submit(id, { answers } = {}) {
      const activityId = integerValue(id)
      if (activityId == null || activityId <= 0) throw new ApiError(400, 'INVALID_ANSWERS')
      if (!Array.isArray(answers) || !answers.length) throw new ApiError(400, 'INVALID_ANSWERS')
      const mappedAnswers = answers.map(answer => {
        if (!answer || typeof answer !== 'object') throw new ApiError(400, 'INVALID_ANSWERS')
        const questionId = integerValue(answer.questionId)
        const optionIndex = integerValue(answer.optionId)
        if (questionId == null || questionId <= 0 || optionIndex == null || optionIndex < 0) {
          throw new ApiError(400, 'INVALID_ANSWERS')
        }
        return { questionId, optionIndex }
      })
      let result
      try { result = await request('POST', '/app/records/submit', { activityId, answers: mappedAnswers }) }
      catch (error) {
        if (error.status === 409) {
          let existing
          try { existing = (await submissions()).find(item => item.activityId === String(activityId)) }
          catch {}
          throw new ApiError(409, 'ALREADY_SUBMITTED', existing ? { submissionId: existing.id } : undefined)
        }
        throw error
      }
      const submittedId = recordId(result)
      if (submittedId) return { id: submittedId }
      const record = (await submissions()).find(item => item.activityId === String(activityId))
      if (!record) throw invalidResponse()
      return record
    },
    async report(id) {
      if (id == null || String(id).trim() === '') throw new ApiError(404, 'NOT_FOUND')
      const path = `/app/reports/${encodeURIComponent(id)}`
      const state = requireObject(await request('GET', `${path}/status`))
      const status = reportStates[state.status]
      if (!status) throw invalidResponse()
      if (status !== 'READY') return { status, report: null }
      const [body, records] = await Promise.all([
        request('GET', path),
        submissions().catch(() => []),
      ])
      const report = requireObject(body)
      if (report.totalScore == null || typeof report.riskLevel !== 'string'
        || typeof report.suggestion !== 'string') throw invalidResponse()
      const dimensionScores = report.dimensionScores
      const dimensions = dimensionScores && typeof dimensionScores === 'object' && !Array.isArray(dimensionScores)
        ? Object.entries(dimensionScores).map(([name, score]) => ({ name, score }))
        : []
      return {
        status,
        report: {
          activityTitle: records.find(item => item.id === String(id))?.activityTitle ?? '个人评估报告',
          totalScore: report.totalScore,
          resultLabel: report.riskLevel,
          summary: report.suggestion,
          questionnaireVersionId: report.questionnaireVersionId ?? '—',
          ruleVersionId: report.ruleVersionId ?? '—',
          dimensions,
        },
      }
    },
  }
}
