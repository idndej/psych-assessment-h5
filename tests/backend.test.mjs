import test from 'node:test'
import assert from 'node:assert/strict'
import { createBackendApi } from '../src/api/backend.mjs'

function setup(routes) {
  const calls = []
  const api = createBackendApi(async (request) => {
    calls.push(request)
    const key = `${request.method} ${request.path}`
    assert.ok(Object.hasOwn(routes, key), key)
    return { status: 200, payload: { code: 200, data: routes[key] } }
  }, { readToken: () => 'test-session', onUnauthorized() {} })
  return { api, calls }
}

test('real activity and questionnaire are mapped into the H5 form', async () => {
  const { api, calls } = setup({
    'GET /app/activities': [{ id: 9, status: 1, title: '示例', canSubmit: true, questionnaireVersionId: 12,
      startTime: '2026-11-24 00:00:00', endTime: '2026-11-26 23:59:59' }],
    'GET /app/activities/9/questionnaire': { questionnaireVersionId: 12, questions: [{ id: 21, title: '题目', options: [{ text: '示例选项', score: 4 }] }] },
  })
  const activity = await api.activity('9')
  assert.equal(activity.status, 'OPEN')
  assert.equal(activity.questionnaire.versionId, '12')
  assert.deepEqual(activity.questionnaire.questions[0], { id: '21', title: '题目', type: 'SINGLE', options: [{ id: '0', label: '示例选项' }] })
  assert.ok(calls.every((request) => request.token === 'test-session'))
})

test('closed activity skips questionnaire request', async () => {
  const { api } = setup({ 'GET /app/activities': [{ id: 8, title: '结束', status: 2, canSubmit: false, recordId: 19 }] })
  const activity = await api.activity('8')
  assert.equal(activity.status, 'CLOSED')
  assert.equal(activity.submissionId, '19')
  assert.equal(activity.questionnaire, null)
})

test('unknown activity time never enables submission', async () => {
  const { api } = setup({ 'GET /app/activities': [{ id: 6, title: '时间待定', status: 1, canSubmit: true }] })
  const activity = await api.activity('6')
  assert.equal(activity.status, 'UNKNOWN')
  assert.equal(activity.canSubmit, false)
  assert.equal(activity.questionnaire, null)
})

test('pending and failed reports do not fetch report body', async () => {
  for (const [status, expected] of [[0, 'PENDING'], [2, 'FAILED']]) {
    const { api } = setup({ 'GET /app/reports/7/status': { status, taskStatus: 1 } })
    assert.deepEqual(await api.report('7'), { status: expected, report: null })
  }
})

test('business 401 in HTTP 200 triggers session expiry', async () => {
  let expired = false
  const api = createBackendApi(async () => ({ status: 200, payload: { code: 401, data: null } }), {
    readToken: () => 'expired', onUnauthorized: () => { expired = true },
  })
  await assert.rejects(api.me(), { status: 401 })
  assert.equal(expired, true)
})

test('submit maps H5 answers to backend numbers and returns the record ID', async () => {
  const { api, calls } = setup({ 'POST /app/records/submit': { recordId: 31 } })
  const result = await api.submit('9', { answers: [{ questionId: '21', optionId: '0' }] })
  assert.equal(result.id, '31')
  assert.deepEqual(calls.find(request => request.method === 'POST').body, {
    activityId: 9, answers: [{ questionId: 21, optionIndex: 0 }],
  })
})

test('duplicate submission resolves the existing record for direct report navigation', async () => {
  const api = createBackendApi(async (request) => {
    if (request.path === '/app/records/submit') return { status: 409, payload: { code: 409, data: null } }
    if (request.path === '/app/records') return { status: 200, payload: { code: 200, data: [{
      recordId: 19, activityId: 9, activityTitle: '示例', submitTime: '2026-11-25T10:00:00', reportStatus: 1,
    }] } }
    throw new Error(request.path)
  }, { readToken: () => 'test-session', onUnauthorized() {} })
  await assert.rejects(api.submit('9', { answers: [] }), (error) => error.status === 409
    && error.code === 'ALREADY_SUBMITTED' && error.details.submissionId === '19')
})

test('ready report joins the activity title and dimensions in H5 shape', async () => {
  const { api } = setup({
    'GET /app/reports/7/status': { status: 1, taskStatus: 3 },
    'GET /app/reports/7': {
      totalScore: 42, riskLevel: '低风险', suggestion: '保持规律作息', questionnaireVersionId: 12,
      ruleVersionId: 4, dimensionScores: { 情绪: 20, 睡眠: 22 },
    },
    'GET /app/records': [{ recordId: 7, activityId: 9, activityTitle: '示例活动', submitTime: '2026-11-25 10:00:00', reportStatus: 1 }],
  })
  assert.deepEqual(await api.report('7'), {
    status: 'READY',
    report: {
      activityTitle: '示例活动', totalScore: 42, resultLabel: '低风险', summary: '保持规律作息',
      questionnaireVersionId: 12, ruleVersionId: 4,
      dimensions: [{ name: '情绪', score: 20 }, { name: '睡眠', score: 22 }],
    },
  })
})
