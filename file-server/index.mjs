import { createHash } from 'node:crypto'
import { createServer } from 'node:http'

const sizeBytes = 50_000
const blocks = Array.from({ length: Math.ceil(sizeBytes / 32) }, (_, index) =>
  createHash('sha256').update('reach-check-file-v1:' + index).digest(),
)
const file = Buffer.concat(blocks).subarray(0, sizeBytes)
const sha256 = createHash('sha256').update(file).digest('hex')
const metadata = Buffer.from(JSON.stringify({ sha256, sizeBytes }))
const routes = new Map([
  ['/reach-check/file.bin', { type: 'application/octet-stream', body: file }],
  ['/reach-check/metadata.json', { type: 'application/json', body: metadata }],
  ['/health', { type: 'text/plain', body: Buffer.from('ok') }],
])

const port = Number(process.env.PORT ?? 8080)
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error('PORT must be an integer between 1 and 65535')
}

const server = createServer((request, response) => {
  const route = routes.get(request.url ?? '')
  if (!route) {
    response.writeHead(404).end()
    return
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  response.writeHead(200, {
    'Content-Type': route.type,
    'Content-Length': route.body.length,
    'Cache-Control': 'no-store, no-transform',
    'X-Content-Type-Options': 'nosniff',
  }).end(request.method === 'HEAD' ? undefined : route.body)
})

server.listen(port, '0.0.0.0', () => {
  console.info('File server listening on port', port)
})

process.on('SIGTERM', () => server.close())
