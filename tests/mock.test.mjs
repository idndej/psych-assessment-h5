import assert from 'node:assert/strict'
import test from 'node:test'
import { createApi } from '../src/api/client.mjs'
import { createMockTransport, demoLogin } from '../src/api/mock.mjs'

function setup(options) {
  let token = ''
  let expired = false
  const api = createApi(createMockTransport(options), {
    readToken: () => token,
    onUnauthorized: () => { expired = true },
  })
  return { api, setToken: (value) => { token = value }, expired: () => expired }
}

async function signedIn(options) {
  const session = setup(options)
  const { token } = await session.api.login(demoLogin)
  session.setToken(token)
  return session.api
}

test('认证错误与会话过期走不同的页面处理', async () => {
  const session = setup()
  await assert.rejects(session.api.login({ username: 'unknown', password: 'invalid' }), { status: 401, code: 'INVALID_CREDENTIALS' })
  assert.equal(session.expired(), false)
  await assert.rejects(session.api.me(), { status: 401, code: 'UNAUTHORIZED' })
  assert.equal(session.expired(), true)
})

test('活动状态与参与资格可演示，不下发不可填写活动的题目', async () => {
  const api = await signedIn()
  const activities = await api.activities()
  assert.deepEqual(new Set(activities.map(({ status }) => status)), new Set(['UPCOMING', 'OPEN', 'ENDED', 'CLOSED']))
  assert.ok(!activities.some(({ id }) => id === 'outside-list'))
  assert.equal((await api.activity('upcoming')).questionnaire, null)
  await assert.rejects(api.activity('outside-list'), { status: 403 })
  await assert.rejects(api.submit('closed', {}), { status: 409, code: 'ACTIVITY_UNAVAILABLE' })
})

test('模拟提交校验题目与版本，重复提交能取回原记录', async () => {
  const api = await signedIn()
  const { questionnaire } = await api.activity('open')
  const answers = questionnaire.questions.map((question) => ({ questionId: question.id, optionId: question.options[0].id }))
  await assert.rejects(api.submit('open', { questionnaireVersionId: 'stale', answers }), { code: 'QUESTIONNAIRE_CHANGED' })
  await assert.rejects(api.submit('open', { questionnaireVersionId: questionnaire.versionId, answers: answers.slice(1) }), { status: 422 })
  const payload = { questionnaireVersionId: questionnaire.versionId, answers }
  const submission = await api.submit('open', payload)
  await assert.rejects(api.submit('open', payload), (error) => error.status === 409 && error.details.submissionId === submission.id)
  assert.equal((await api.submissions()).filter(({ activityId }) => activityId === 'open').length, 1)
})

test('新报告可由等待变为成功，预置失败报告不携带结果', async () => {
  let now = Date.parse('2026-11-24T12:00:00+08:00')
  const api = await signedIn({ now: () => now })
  const { questionnaire } = await api.activity('open')
  const answers = questionnaire.questions.map((question) => ({ questionId: question.id, optionId: question.options[0].id }))
  const submission = await api.submit('open', { questionnaireVersionId: questionnaire.versionId, answers })
  assert.deepEqual(await api.report(submission.id), { status: 'PENDING', report: null })
  now += 5000
  const ready = await api.report(submission.id)
  assert.equal(ready.status, 'READY')
  assert.equal(ready.report.questionnaireVersionId, questionnaire.versionId)
  assert.deepEqual(await api.report('seed-failed'), { status: 'FAILED', report: null })
  await assert.rejects(api.report('other-student-record'), { status: 403 })
})

test('资料修改仅接受本人显示名称', async () => {
  const api = await signedIn()
  const original = await api.me()
  await api.updateMe({ displayName: ' 实训同学 ', groupName: '不应修改' })
  assert.deepEqual(await api.me(), { ...original, displayName: '实训同学' })
})

test('模拟响应与内部场景隔离，调用方修改不会污染后续读取', async () => {
  const api = await signedIn()
  const first = await api.activities()
  first[0].title = '被修改'
  const second = await api.activities()
  assert.notEqual(second[0].title, '被修改')
})
