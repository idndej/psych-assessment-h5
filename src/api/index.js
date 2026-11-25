import { ApiError, createApi } from './client.mjs'
import { createBackendApi } from './backend.mjs'

export const isDemo = import.meta.env.MODE === 'demo'
let sessionToken = ''
let mockModule
let mockTransport

function readMock() {
  return mockModule ??= import('./mock.mjs')
}

export function readDemoCredentials() {
  return isDemo ? readMock().then(({ demoLogin }) => demoLogin) : null
}

const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')
const transport = isDemo
  ? async (request) => {
      const { createMockTransport } = await readMock()
      mockTransport ??= createMockTransport()
      return mockTransport(request)
    }
  : ({ method, path, body, token }) => new Promise((resolve, reject) => {
      uni.request({
        url: `${apiBase}${path}`, method, data: body, timeout: 10000,
        header: token ? { Authorization: `Bearer ${token}` } : {},
        success: ({ statusCode, data }) => resolve({ status: statusCode, payload: data }),
        fail: reject,
      })
    })

export function leaveSession() {
  sessionToken = ''
  mockTransport = undefined
  uni.reLaunch({ url: '/pages/login/index' })
}

export function ensureSession() {
  if (sessionToken) return true
  leaveSession()
  return false
}

const createModeApi = isDemo ? createApi : createBackendApi
export const api = createModeApi(transport, { readToken: () => sessionToken, onUnauthorized: leaveSession })

export async function signIn(credentials) {
  const session = await api.login(credentials)
  if (!session || typeof session.token !== 'string' || !session.token.trim()) throw new ApiError(200, 'INVALID_RESPONSE')
  sessionToken = session.token
}
