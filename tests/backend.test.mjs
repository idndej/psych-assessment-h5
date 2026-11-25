import test from 'node:test'
import assert from 'node:assert/strict'
import { createBackendApi } from '../src/api/backend.mjs'

const FIXED_NOW = Date.parse('2026-11-25T12:00:00+08:00')
const validAnswers = [{ questionId: '21', optionId: '0' }]

function ok(data) {
  return { status: 200, payload: { code: 200, data } }
}

function setup(routes, { now = () => FIXED_NOW, session } = {}) {
  const calls = []
  const api = createBackendApi(async (request) => {
    calls.push(request)
    if (typeof routes === 'function') return routes(request)
    const key = `${request.method} ${request.path}`
    assert.ok(Object.hasOwn(routes, key), key)
    return ok(routes[key])
  }, session ?? { readToken: () => 'test-session', onUnauthorized() {} }, { now })
  return { api, calls }
}

function activity(overrides = {}) {
  return {
    id: 9, title: '示例活动', description: '说明', status: 1, canSubmit: true,
    startTime: '2026-11-24 00:00:00', endTime: '2026-11-26 23:59:59', ...overrides,
  }
}

test('real activity and questionnaire are mapped into the H5 form', async () => {
  const { api, calls } = setup({
    'GET /app/activities': [activity({ questionnaireVersionId: 12 })],
    'GET /app/activities/9/questionnaire': {
      questionnaireVersionId: 12,
      questions: [{ id: 21, title: '题目', options: [{ text: '示例选项', score: 4 }] }],
    },
  })
  const result = await api.activity('9')
  assert.equal(result.status, 'OPEN')
  assert.equal(result.canSubmit, true)
  assert.equal(result.questionnaire.versionId, '12')
  assert.deepEqual(result.questionnaire.questions[0], {
    id: '21', title: '题目', type: 'SINGLE', options: [{ id: '0', label: '示例选项' }],
  })
  assert.ok(calls.every(request => request.token === 'test-session'))
})

test('closed activity skips the questionnaire request', async () => {
  const { api, calls } = setup({
    'GET /app/activities': [activity({ status: 2, canSubmit: false, recordId: 19 })],
  })
  const result = await api.activity('9')
  assert.equal(result.status, 'CLOSED')
  assert.equal(result.submissionId, '19')
  assert.equal(result.questionnaire, null)
  assert.equal(calls.length, 1)
})

test('activity status and time boundaries are evaluated deterministically', async () => {
  const cases = [
    ['before start', '2026-11-25T09:59:59+08:00', 'UPCOMING', false],
    ['at start', '2026-11-25T10:00:00+08:00', 'OPEN', true],
    ['before end', '2026-11-25T11:59:59+08:00', 'OPEN', true],
    ['at end', '2026-11-25T12:00:00+08:00', 'ENDED', false],
  ]
  for (const [label, current, expectedStatus, expectedCanSubmit] of cases) {
    const { api } = setup({
      'GET /app/activities': [activity({
        startTime: '2026-11-25 10:00:00', endTime: '2026-11-25 12:00:00',
      })],
    }, { now: () => Date.parse(current) })
    const [result] = await api.activities()
    assert.equal(result.status, expectedStatus, label)
    assert.equal(result.canSubmit, expectedCanSubmit, label)
    assert.equal(result.startsAt, '2026-11-25T10:00:00+08:00', label)
  }
})

test('closed status wins over an otherwise open time window', async () => {
  const { api } = setup({
    'GET /app/activities': [activity({
      status: 2, canSubmit: true,
      startTime: '2026-11-25 10:00:00', endTime: '2026-11-25 14:00:00',
    })],
  })
  const [result] = await api.activities()
  assert.equal(result.status, 'CLOSED')
  assert.equal(result.canSubmit, false)
})

test('submitted and record-bearing activities cannot submit again', async () => {
  const { api } = setup({
    'GET /app/activities': [
      activity({ id: 1, submitted: true }),
      activity({ id: 2, recordId: 31 }),
    ],
  })
  const results = await api.activities()
  assert.equal(results[0].status, 'OPEN')
  assert.equal(results[0].canSubmit, false)
  assert.equal(results[0].submissionId, null)
  assert.equal(results[1].canSubmit, false)
  assert.equal(results[1].submissionId, '31')
})

test('invalid or reversed time windows never enable submission', async () => {
  const { api } = setup({
    'GET /app/activities': [
      activity({ id: 1, startTime: 'not-a-date', endTime: '2026-11-26 23:59:59' }),
      activity({ id: 2, startTime: '2026-11-26 10:00:00', endTime: '2026-11-25 10:00:00' }),
    ],
  })
  const results = await api.activities()
  assert.ok(results.every(result => result.status === 'UNKNOWN' && result.canSubmit === false))
})

test('time strings are normalized to China Standard Time without changing offsets', async () => {
  const { api } = setup({
    'GET /app/activities': [
      activity({ id: 1, startTime: '2026-11-25 10:00:00', endTime: '2026-11-25 14:00:00' }),
      activity({ id: 2, startTime: '2026-11-25T10:00:00+08:00', endTime: '2026-11-25T14:00:00+08:00' }),
    ],
  })
  const results = await api.activities()
  assert.equal(results[0].startsAt, '2026-11-25T10:00:00+08:00')
  assert.equal(results[1].startsAt, '2026-11-25T10:00:00+08:00')
  assert.ok(results.every(result => result.status === 'OPEN'))
})

test('malformed activity data is rejected instead of crashing', async () => {
  for (const data of [null, {}, [null]]) {
    const { api } = setup({ 'GET /app/activities': data })
    await assert.rejects(api.activities(), { code: 'INVALID_RESPONSE' })
  }
})

test('profile mapping requires an identity and a display name', async () => {
  const { api } = setup({
    'GET /app/user/profile': { id: 7, name: '张三', dept: '计算机学院' },
  })
  assert.deepEqual(await api.me(), { id: '7', displayName: '张三', groupName: '计算机学院' })
  for (const data of [null, { id: 7 }, { name: '张三' }]) {
    const { api: broken } = setup({ 'GET /app/user/profile': data })
    await assert.rejects(broken.me(), { code: 'INVALID_RESPONSE' })
  }
})

test('submission records map report states and require record identifiers', async () => {
  const { api } = setup({
    'GET /app/records': [{
      recordId: 7, activityId: 9, activityTitle: '示例活动',
      submitTime: '2026-11-25 10:00:00', reportStatus: 1,
    }],
  })
  assert.deepEqual(await api.submissions(), [{
    id: '7', activityId: '9', activityTitle: '示例活动',
    submittedAt: '2026-11-25T10:00:00+08:00', reportStatus: 'READY',
  }])
  for (const data of [null, {}, [{ activityId: 9 }]]) {
    const { api: broken } = setup({ 'GET /app/records': data })
    await assert.rejects(broken.submissions(), { code: 'INVALID_RESPONSE' })
  }
})

test('questionnaire responses must contain a version and usable questions', async () => {
  const cases = [
    { questions: [{ id: 21, title: '题目', options: [{ text: '选项' }] }] },
    { questionnaireVersionId: 12, questions: [] },
    { questionnaireVersionId: 12, questions: [{ id: 21, title: '题目', options: [{}] }] },
  ]
  for (const form of cases) {
    const { api } = setup({
      'GET /app/activities': [activity()],
      'GET /app/activities/9/questionnaire': form,
    })
    await assert.rejects(api.activity('9'), { code: 'INVALID_RESPONSE' })
  }
})

test('invalid answers are rejected before the transport is called', async () => {
  const cases = [
    ['9', { answers: [] }],
    ['9', { answers: [{ questionId: '', optionId: '0' }] }],
    ['9', { answers: [{ questionId: '21', optionId: '-1' }] }],
    ['9', { answers: [{ questionId: '21', optionId: null }] }],
    ['9', { answers: [{ questionId: '21', optionId: '' }] }],
    ['9', { answers: [{ questionId: '21', optionId: true }] }],
    ['9', { answers: [{ questionId: '21.5', optionId: '0' }] }],
    ['0', { answers: validAnswers }],
    [true, { answers: validAnswers }],
    ['9', { answers: [null] }],
  ]
  for (const [id, payload] of cases) {
    const { api, calls } = setup({})
    await assert.rejects(api.submit(id, payload), { status: 400, code: 'INVALID_ANSWERS' })
    assert.equal(calls.length, 0)
  }
})

test('submit maps H5 answers to backend numbers and returns the record ID', async () => {
  const { api, calls } = setup({ 'POST /app/records/submit': { recordId: 31 } })
  const result = await api.submit('9', { answers: validAnswers })
  assert.equal(result.id, '31')
  assert.deepEqual(calls.find(request => request.method === 'POST').body, {
    activityId: 9, answers: [{ questionId: 21, optionIndex: 0 }],
  })
})

test('submit falls back to the record list when the response has no record ID', async () => {
  const { api } = setup({
    'POST /app/records/submit': { message: 'success' },
    'GET /app/records': [{
      recordId: 19, activityId: 9, activityTitle: '示例活动',
      submitTime: '2026-11-25T10:00:00', reportStatus: 0,
    }],
  })
  assert.equal((await api.submit('9', { answers: validAnswers })).id, '19')
})

test('submit rejects when neither the response nor the record list has an ID', async () => {
  const { api } = setup({
    'POST /app/records/submit': {},
    'GET /app/records': [],
  })
  await assert.rejects(api.submit('9', { answers: validAnswers }), { code: 'INVALID_RESPONSE' })
})

test('duplicate submission resolves the existing record for direct report navigation', async () => {
  const { api } = setup(request => {
    if (request.path === '/app/records/submit') return { status: 409, payload: { code: 409, data: null } }
    if (request.path === '/app/records') return ok([{
      recordId: 19, activityId: 9, activityTitle: '示例活动',
      submitTime: '2026-11-25T10:00:00', reportStatus: 1,
    }])
    throw new Error(request.path)
  })
  await assert.rejects(api.submit('9', { answers: validAnswers }), error => error.status === 409
    && error.code === 'ALREADY_SUBMITTED' && error.details.submissionId === '19')
})

test('duplicate submission survives a failed record lookup', async () => {
  const { api } = setup(request => {
    if (request.path === '/app/records/submit') return { status: 409, payload: { code: 409, data: null } }
    if (request.path === '/app/records') return { status: 500, payload: { code: 500, data: null } }
    throw new Error(request.path)
  })
  await assert.rejects(api.submit('9', { answers: validAnswers }), error => error.status === 409
    && error.code === 'ALREADY_SUBMITTED' && error.details === undefined)
})

test('pending and failed reports do not fetch the report body', async () => {
  for (const [status, expected] of [[0, 'PENDING'], [2, 'FAILED']]) {
    const { api, calls } = setup({ 'GET /app/reports/7/status': { status, taskStatus: 1 } })
    assert.deepEqual(await api.report('7'), { status: expected, report: null })
    assert.equal(calls.length, 1)
  }
})

test('unknown report status is rejected', async () => {
  const { api } = setup({ 'GET /app/reports/7/status': { status: 3, taskStatus: 1 } })
  await assert.rejects(api.report('7'), { code: 'INVALID_RESPONSE' })
})

test('ready report joins the activity title and dimensions in H5 shape', async () => {
  const { api } = setup({
    'GET /app/reports/7/status': { status: 1, taskStatus: 3 },
    'GET /app/reports/7': {
      totalScore: 42, riskLevel: '低风险', suggestion: '保持规律作息', questionnaireVersionId: 12,
      ruleVersionId: 4, dimensionScores: { 情绪: 20, 睡眠: 22 },
    },
    'GET /app/records': [{
      recordId: 7, activityId: 9, activityTitle: '示例活动',
      submitTime: '2026-11-25 10:00:00', reportStatus: 1,
    }],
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

test('ready report survives a missing record list and optional fields', async () => {
  const { api } = setup(request => {
    if (request.path === '/app/reports/7/status') return ok({ status: 1 })
    if (request.path === '/app/reports/7') {
      return ok({ totalScore: 42, riskLevel: '低风险', suggestion: '保持规律作息' })
    }
    if (request.path === '/app/records') return { status: 500, payload: { code: 500, data: null } }
    throw new Error(request.path)
  })
  assert.deepEqual(await api.report('7'), {
    status: 'READY',
    report: {
      activityTitle: '个人评估报告', totalScore: 42, resultLabel: '低风险',
      summary: '保持规律作息', questionnaireVersionId: '—', ruleVersionId: '—', dimensions: [],
    },
  })
})

test('ready report rejects incomplete report bodies', async () => {
  const { api } = setup({
    'GET /app/reports/7/status': { status: 1 },
    'GET /app/reports/7': { totalScore: 42, riskLevel: '低风险' },
  })
  await assert.rejects(api.report('7'), { code: 'INVALID_RESPONSE' })
})

test('profile update sends only the display name and re-reads the profile', async () => {
  const calls = []
  const api = createBackendApi(async (request) => {
    calls.push(request)
    if (request.method === 'PUT') return ok(null)
    if (request.method === 'GET' && request.path === '/app/user/profile') {
      return ok({ id: 7, name: '新的名字', dept: '计算机学院' })
    }
    throw new Error(request.path)
  }, { readToken: () => 'test-session', onUnauthorized() {} }, { now: () => FIXED_NOW })
  assert.deepEqual(await api.updateMe({ displayName: '新的名字' }), {
    id: '7', displayName: '新的名字', groupName: '计算机学院',
  })
  assert.deepEqual(calls[0].body, { name: '新的名字' })
  assert.equal(calls[0].method, 'PUT')
})

test('profile update rejects blank or overlong names without network access', async () => {
  for (const displayName of ['', '   ', '名'.repeat(31), undefined]) {
    const { api, calls } = setup({})
    await assert.rejects(api.updateMe({ displayName }), { code: 'INVALID_PROFILE' })
    assert.equal(calls.length, 0)
  }
})
