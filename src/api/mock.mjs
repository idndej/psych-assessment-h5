import { createScene } from './mock-scene.mjs'

export const demoLogin = Object.freeze({ username: 'demo', password: 'demo123' })

export function createMockTransport({ now = Date.now } = {}) {
  const { activities, questionnaire, submissions } = createScene(now())
  const readyAt = new Map()
  const sessionToken = 'teaching-demo-session'
  const profile = { id: 'demo-student', displayName: '实训同学', groupName: '教学模拟班' }
  const respond = (data, status = 200) => ({ status, payload: { data: JSON.parse(JSON.stringify(data)) } })
  const fail = (status, code, details) => ({ status, payload: { code, details } })

  function getActivityView(activity) {
    const submission = submissions.find((record) => record.activityId === activity.id)
    return { ...activity, canSubmit: activity.status === 'OPEN' && !submission, submissionId: submission?.id ?? null }
  }

  function getSubmissionView(record) {
    const reportStatus = readyAt.has(record.id) && now() >= readyAt.get(record.id) ? 'READY' : record.reportStatus
    return { ...record, reportStatus }
  }

  function answersMatch(answers) {
    return Array.isArray(answers) && answers.length === questionnaire.questions.length && questionnaire.questions.every(
      (question) => answers.some((answer) => answer?.questionId === question.id && question.options.some((option) => option.id === answer.optionId)),
    )
  }

  return async ({ method, path, body, token }) => {
    if (path === '/auth/login' && method === 'POST') {
      return body?.username === demoLogin.username && body?.password === demoLogin.password
        ? respond({ token: sessionToken }) : fail(401, 'INVALID_CREDENTIALS')
    }
    if (token !== sessionToken) return fail(401, 'UNAUTHORIZED')

    if (path === '/me' && method === 'GET') return respond(profile)
    if (path === '/me' && method === 'PUT') {
      const displayName = typeof body?.displayName === 'string' ? body.displayName.trim() : ''
      if (!displayName || displayName.length > 30) return fail(422, 'INVALID_PROFILE')
      profile.displayName = displayName
      return respond(profile)
    }
    if (path === '/my/activities' && method === 'GET') {
      return respond(activities.filter((activity) => activity.id !== 'outside-list').map(getActivityView))
    }
    if (path === '/my/submissions' && method === 'GET') {
      return respond(submissions.map(getSubmissionView).sort((first, second) => second.submittedAt.localeCompare(first.submittedAt)))
    }

    const activityMatch = /^\/activities\/([^/]+)(\/submissions)?$/.exec(path)
    if (activityMatch) {
      const activityId = decodeURIComponent(activityMatch[1])
      const activity = activities.find((entry) => entry.id === activityId)
      if (!activity) return fail(404, 'NOT_FOUND')
      if (activityId === 'outside-list') return fail(403, 'FORBIDDEN')
      const view = getActivityView(activity)
      if (method === 'GET' && !activityMatch[2]) return respond({ ...view, questionnaire: view.canSubmit ? questionnaire : null })
      if (method === 'POST' && activityMatch[2]) {
        if (view.submissionId) return fail(409, 'ALREADY_SUBMITTED', { submissionId: view.submissionId })
        if (!view.canSubmit) return fail(409, 'ACTIVITY_UNAVAILABLE')
        if (body?.questionnaireVersionId !== questionnaire.versionId) return fail(409, 'QUESTIONNAIRE_CHANGED')
        if (!answersMatch(body?.answers)) return fail(422, 'INVALID_ANSWERS')
        const record = {
          id: `demo-${activityId}`, activityId, activityTitle: activity.title,
          submittedAt: new Date(now()).toISOString(), reportStatus: 'PENDING',
        }
        submissions.push(record)
        readyAt.set(record.id, now() + 4000)
        return respond(record, 201)
      }
    }

    const reportMatch = /^\/submissions\/([^/]+)\/report$/.exec(path)
    if (reportMatch && method === 'GET') {
      const submissionId = decodeURIComponent(reportMatch[1])
      if (submissionId === 'other-student-record') return fail(403, 'FORBIDDEN')
      const record = submissions.find((entry) => entry.id === submissionId)
      if (!record) return fail(404, 'NOT_FOUND')
      const { reportStatus } = getSubmissionView(record)
      const report = reportStatus === 'READY' ? {
        activityTitle: record.activityTitle,
        questionnaireVersionId: questionnaire.versionId,
        ruleVersionId: 'demo-rule-v1',
        totalScore: 6,
        resultLabel: '示例区间',
        dimensions: [{ name: '学习安排', score: 4 }, { name: '资源了解', score: 2 }],
        summary: '这是固定的界面演示数据，不由作答计算，也不反映你的心理健康状况。',
      } : null
      return respond({ status: reportStatus, report })
    }
    return fail(404, 'NOT_FOUND')
  }
}
