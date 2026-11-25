import { createServer, request as httpRequest } from 'node:http'
import { request as httpsRequest } from 'node:https'
import { readFile, stat } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))

function argument(name, fallback) {
  const index = process.argv.indexOf(name)
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback
}

const root = resolve(projectRoot, argument('--root', 'dist/build/h5'))
const host = argument('--host', process.env.HOST || '127.0.0.1')
const port = Number(argument('--port', process.env.PORT || '4173'))
const apiTarget = new URL(process.env.API_TARGET || argument('--api-target', 'http://161.35.127.13:8080'))

if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port')
if (!['http:', 'https:'].includes(apiTarget.protocol)) throw new Error('API target must use HTTP or HTTPS')
if (apiTarget.pathname !== '/') throw new Error('API target must be an origin without a path')
const indexInfo = await stat(resolve(root, 'index.html')).catch(() => null)
if (!indexInfo?.isFile()) throw new Error(`Missing index.html in ${root}`)

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
}

function cacheControl(pathname) {
  if (pathname.endsWith('/index.html') || pathname === '/') return 'no-store'
  if (pathname.startsWith('/assets/')) return 'public, max-age=31536000, immutable'
  return 'no-cache'
}

async function sendFile(request, response, filePath, pathname) {
  const info = await stat(filePath)
  if (!info.isFile()) throw new Error('Not a file')
  const body = await readFile(filePath)
  response.writeHead(200, {
    'Content-Type': mimeTypes[extname(filePath).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': body.length,
    'Cache-Control': cacheControl(pathname),
    'X-Content-Type-Options': 'nosniff',
  })
  response.end(request.method === 'HEAD' ? undefined : body)
}

function proxy(request, response) {
  const transport = apiTarget.protocol === 'https:' ? httpsRequest : httpRequest
  const upstream = transport({
    protocol: apiTarget.protocol,
    hostname: apiTarget.hostname,
    port: apiTarget.port || (apiTarget.protocol === 'https:' ? 443 : 80),
    method: request.method,
    path: request.url,
    headers: { ...request.headers, host: apiTarget.host },
  }, (upstreamResponse) => {
    response.writeHead(upstreamResponse.statusCode ?? 502, upstreamResponse.headers)
    upstreamResponse.pipe(response)
  })
  upstream.setTimeout(15000, () => upstream.destroy(new Error('Upstream timeout')))
  upstream.on('error', () => {
    if (response.headersSent) {
      response.destroy()
      return
    }
    response.writeHead(502, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    })
    response.end(JSON.stringify({ code: 502, msg: 'API upstream unavailable', data: null }))
  })
  request.on('aborted', () => upstream.destroy())
  request.pipe(upstream)
}

async function serveStatic(request, response) {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
  const requested = resolve(root, `.${pathname}`)
  if (requested !== root && !requested.startsWith(root + sep)) {
    response.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end('Forbidden')
    return
  }
  const filePath = pathname.endsWith('/') ? resolve(requested, 'index.html') : requested
  try {
    await sendFile(request, response, filePath, pathname)
    return
  } catch {}
  if (pathname.startsWith('/assets/') || extname(pathname)) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end('Not found')
    return
  }
  await sendFile(request, response, resolve(root, 'index.html'), '/index.html')
}

const server = createServer(async (request, response) => {
  try {
    if (request.url === '/api' || request.url?.startsWith('/api/')) {
      proxy(request, response)
      return
    }
    await serveStatic(request, response)
  } catch {
    if (!response.headersSent) {
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    }
    response.end('Internal server error')
  }
})

server.listen(port, host, () => {
  console.log(`H5 preview: http://${host}:${port}/`)
  console.log(`Static root: ${root}`)
  console.log(`API proxy: /api -> ${apiTarget.origin}`)
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)))
}
