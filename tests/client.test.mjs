import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequest } from '../src/api/client.mjs'

function setup(handler, { token = 'token', currentToken = () => token } = {}) {
  const calls = []
  let unauthorized = 0
  const request = createRequest(async (input) => {
    calls.push(input)
    return handler(input)
  }, { readToken: currentToken, onUnauthorized: () => { unauthorized += 1 } })
  return { request, calls, unauthorized: () => unauthorized }
}

test('HTTP auth errors take precedence over a success business code', async () => {
  const { request, unauthorized } = setup(() => ({
    status: 401, payload: { code: 200, data: null },
  }))
  await assert.rejects(request('GET', '/me'), { status: 401, code: 200 })
  assert.equal(unauthorized(), 1)
})

test('HTTP server errors take precedence over a success business code', async () => {
  const { request, unauthorized } = setup(() => ({
    status: 500, payload: { code: 200, data: null },
  }))
  await assert.rejects(request('GET', '/me'), { status: 500, code: 200 })
  assert.equal(unauthorized(), 0)
})

test('business 401 inside HTTP 200 expires the session', async () => {
  const { request, unauthorized } = setup(() => ({
    status: 200, payload: { code: 401, data: null },
  }))
  await assert.rejects(request('GET', '/me'), { status: 401, code: 401 })
  assert.equal(unauthorized(), 1)
})

test('business 500 inside HTTP 200 is surfaced as an error', async () => {
  const { request, unauthorized } = setup(() => ({
    status: 200, payload: { code: 500, data: null },
  }))
  await assert.rejects(request('GET', '/me'), { status: 500, code: 500 })
  assert.equal(unauthorized(), 0)
})

test('business 403 does not expire the session', async () => {
  const { request, unauthorized } = setup(() => ({
    status: 200, payload: { code: 403, data: null },
  }))
  await assert.rejects(request('GET', '/reports/1'), { status: 403, code: 403 })
  assert.equal(unauthorized(), 0)
})

test('successful responses require an own data field', async () => {
  for (const payload of [null, {}, [], 'data', Object.create({ data: { id: 1 } })]) {
    const { request } = setup(() => ({ status: 200, payload }))
    await assert.rejects(request('GET', '/me'), { code: 'INVALID_RESPONSE' })
  }
})

test('transport failures become NETWORK_ERROR', async () => {
  const { request } = setup(() => { throw new Error('socket closed') })
  await assert.rejects(request('GET', '/me'), { status: 0, code: 'NETWORK_ERROR' })
})

test('a replaced session token is not expired by an old 401', async () => {
  let token = 'old'
  const { request, unauthorized } = setup(() => {
    token = 'new'
    return { status: 401, payload: { code: 401, data: null } }
  }, { currentToken: () => token })
  await assert.rejects(request('GET', '/me'), { status: 401 })
  assert.equal(unauthorized(), 0)
})

test('public requests never expire a session', async () => {
  const { request, unauthorized } = setup(() => ({
    status: 401, payload: { code: 401, data: null },
  }))
  await assert.rejects(request('POST', '/auth/login', {}, false), { status: 401 })
  assert.equal(unauthorized(), 0)
})

test('successful business responses return the data payload', async () => {
  const { request } = setup(() => ({
    status: 200, payload: { code: 200, data: { id: 7 } },
  }))
  assert.deepEqual(await request('GET', '/me'), { id: 7 })
})
