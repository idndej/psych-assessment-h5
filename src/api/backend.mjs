import { ApiError, createRequest } from './client.mjs'

const reportStates = { 0: 'PENDING', 1: 'READY', 2: 'FAILED' }

function localTime(value) {
  return typeof value === 'string' && /^\d{4}-\d\d-\d\d[ T]\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(value)
    ? `${value.replace(' ', 'T')}+08:00` : value
}

function mapActivity(row) {
  const startsAt = localTime(row.startTime)
  const endsAt = localTime(row.endTime)
  let status = 'UNKNOWN'
  if (row.status === 2) status = 'CLOSED'
  if (row.status === 1) {
    const now = Date.now()
    const start = Date.parse(startsAt)
    const end = Date.parse(endsAt)
    status = !Number.isFinite(start) || !Number.isFinite(end) ? 'UNKNOWN'
      : now < start ? 'UPCOMING' : now >= end ? 'ENDED' : 'OPEN'
  }
  const submissionId = row.recordId == null ? null : String(row.recordId)
  const canSubmit = status === 'OPEN' && row.canSubmit === true && row.eligible !== false && !row.submitted && !submissionId
  return { id: String(row.id), title: row.title, description: row.description, status, startsAt, endsAt, canSubmit, submissionId }
}

function recordId(value) {
  if (typeof value === 'number' || typeof value === 'string') return String(value)
  if (value?.recordId != null) return String(value.recordId)
  if (value?.id != null) return String(value.id)
  return null
}

export function createBackendApi(transport, session) {
  const request = createRequest(transport, session)
  async function activities() {
    return (await request('GET', '/app/activities')).map(mapActivity)
  }
  async function me() {
    const profile = await request('GET', '/app/user/profile')
    return { id: String(profile.id), displayName: profile.name, groupName: profile.dept }
  }
  async function submissions() {
    return (await request('GET', '/app/records')).map(row => ({ id: String(row.recordId), activityId: String(row.activityId),
      activityTitle: row.activityTitle, submittedAt: localTime(row.submitTime), reportStatus: reportStates[row.reportStatus] ?? 'UNKNOWN' }))
  }
  return {
    async login(credentials) {
      try { return await request('POST', '/auth/login', credentials, false) }
      catch (error) {
        if ([400, 401].includes(error.status)) throw new ApiError(error.status, 'INVALID_CREDENTIALS')
        throw error
      }
    },
    me, activities, submissions,
    async updateMe({ displayName }) {
      await request('PUT', '/app/user/profile', { name: displayName })
      return me()
    },
    async activity(id) {
      const activity = (await activities()).find(item => item.id === String(id))
      if (!activity) throw new ApiError(404, 'NOT_FOUND')
      if (!activity.canSubmit) return { ...activity, questionnaire: null }
      const form = await request('GET', `/app/activities/${encodeURIComponent(id)}/questionnaire`)
      return { ...activity, questionnaire: { versionId: String(form.questionnaireVersionId), questions: form.questions.map(question => ({
        id: String(question.id), title: question.title, type: 'SINGLE',
        options: question.options.map((option, index) => ({ id: String(index), label: option.text || option.label })),
      })) } }
    },
    async submit(id, { answers }) {
      const body = { activityId: Number(id), answers: answers.map(answer => ({ questionId: Number(answer.questionId), optionIndex: Number(answer.optionId) })) }
      let result
      try { result = await request('POST', '/app/records/submit', body) }
      catch (error) {
        if (error.status === 409) {
          const existing = (await submissions()).find(item => item.activityId === String(id))
          throw new ApiError(409, 'ALREADY_SUBMITTED', existing ? { submissionId: existing.id } : undefined)
        }
        throw error
      }
      const submittedId = recordId(result)
      if (submittedId) return { id: submittedId }
      const record = (await submissions()).find(item => item.activityId === String(id))
      if (!record) throw new ApiError(200, 'INVALID_RESPONSE')
      return record
    },
    async report(id) {
      const path = `/app/reports/${encodeURIComponent(id)}`
      const state = await request('GET', `${path}/status`)
      const status = reportStates[state.status]
      if (!status) throw new ApiError(200, 'INVALID_RESPONSE')
      if (status !== 'READY') return { status, report: null }
      const [body, records] = await Promise.all([request('GET', path), submissions()])
      return { status, report: { activityTitle: records.find(item => item.id === String(id))?.activityTitle ?? '个人评估报告',
        totalScore: body.totalScore, resultLabel: body.riskLevel, summary: body.suggestion,
        questionnaireVersionId: body.questionnaireVersionId, ruleVersionId: body.ruleVersionId,
        dimensions: Object.entries(body.dimensionScores ?? {}).map(([name, score]) => ({ name, score })),
      } }
    },
  }
}
