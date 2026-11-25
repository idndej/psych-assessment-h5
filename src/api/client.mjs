export class ApiError extends Error {
  constructor(status, code, details) {
    super(code)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function createRequest(transport, { readToken, onUnauthorized }) {
  return async function request(method, path, body, requiresAuth = true) {
    const token = requiresAuth ? readToken() : ''
    let response
    try {
      response = await transport({ method, path, body, token })
    } catch {
      throw new ApiError(0, 'NETWORK_ERROR')
    }
    const { status, payload } = response
    const businessCode = typeof payload?.code === 'number' ? payload.code : null
    const effectiveStatus = status >= 200 && status < 300 && businessCode != null ? businessCode : status
    if (effectiveStatus < 200 || effectiveStatus >= 300) {
      if (effectiveStatus === 401 && requiresAuth && token === readToken()) onUnauthorized()
      throw new ApiError(effectiveStatus, payload?.code ?? 'REQUEST_FAILED', payload?.details)
    }
    if (!payload || typeof payload !== 'object' || !Object.prototype.hasOwnProperty.call(payload, 'data')) {
      throw new ApiError(status, 'INVALID_RESPONSE')
    }
    return payload.data
  }
}

export function createApi(transport, session) {
  const request = createRequest(transport, session)
  const activityPath = (activityId) => `/activities/${encodeURIComponent(activityId)}`
  return {
    login: (body) => request('POST', '/auth/login', body, false),
    me: () => request('GET', '/me'),
    updateMe: (body) => request('PUT', '/me', body),
    activities: () => request('GET', '/my/activities'),
    activity: (activityId) => request('GET', activityPath(activityId)),
    submit: (activityId, body) => request('POST', `${activityPath(activityId)}/submissions`, body),
    submissions: () => request('GET', '/my/submissions'),
    report: (submissionId) => request('GET', `/submissions/${encodeURIComponent(submissionId)}/report`),
  }
}
