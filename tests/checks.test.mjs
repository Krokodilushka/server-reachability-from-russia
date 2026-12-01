import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { Agent } from 'undici'
import { telegramFailureMessage } from '../shared/monitoring.ts'
import { downloadFile, geonodeUsername } from '../server/monitoring/download.ts'
import { parseTargetUrl } from '../server/monitoring/targets.ts'
import { nextMinute } from '../server/monitoring/time.ts'

const location = { id: 1, name: 'МТС', country: 'RU', asn: 8359 }
const checkFile = Buffer.alloc(50_000, 42)
const expectedSha256 = createHash('sha256').update(checkFile).digest('hex')

await test('counts bytes when a download ends after a successful HTTP header', async (context) => {
  const server = createServer((request, response) => {
    response.writeHead(200, { 'content-length': checkFile.length })
    if (request.url === '/partial') {
      response.write(checkFile.subarray(0, 16_384))
      setTimeout(() => response.destroy(), 100)
    }
    else {
      response.end(checkFile)
    }
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  assert(address && typeof address !== 'string')
  const url = 'http://127.0.0.1:' + address.port
  const agent = new Agent()
  context.after(async () => {
    await agent.destroy()
    await new Promise(resolve => server.close(resolve))
  })

  const complete = await downloadFile({ url, expectedSha256, expectedBytes: checkFile.length }, location, agent)
  assert.equal(complete.success, true)
  assert.equal(complete.receivedBytes, 50_000)
  const partial = await downloadFile({ url: url + '/partial', expectedSha256, expectedBytes: checkFile.length }, location, agent)
  assert.equal(partial.httpStatus, 200)
  assert.equal(partial.success, false)
  assert.equal(partial.receivedBytes, 16_384)
  const wrongHash = await downloadFile({ url, expectedSha256: '0'.repeat(64), expectedBytes: checkFile.length }, location, agent)
  assert.equal(wrongHash.error, 'SHA-256 mismatch')
})

await test('pins Geonode to the selected ASN and reports successes by country', () => {
  assert.equal(geonodeUsername('account', location), 'account-type-residential-country-ru-asn-8359-strict-on')
  const partial = { country: 'RU', locationName: 'МТС', success: false }
  const healthy = { country: 'DE', locationName: 'Germany', success: true }
  assert.equal(telegramFailureMessage('https://example.com/file', [partial, healthy]),
    'example.com:443 недоступен\nМТС\nДоступность ру 0/1, другие: 1/1')
  assert.equal(telegramFailureMessage('https://example.com/file', [healthy]), null)
})

await test('accepts public domains and IPs on permitted ports', () => {
  assert.equal(parseTargetUrl('https://example.com/file').hostname, 'example.com')
  assert.equal(parseTargetUrl('http://1.1.1.1:80/file').hostname, '1.1.1.1')
  for (const url of ['http://127.0.0.1/file', 'https://[::1]/file', 'http://169.254.169.254/file', 'http://example.com:8080/file']) {
    assert.throws(() => parseTargetUrl(url))
  }
})

await test('schedules the next wall-clock minute without drift', () => {
  assert.equal(nextMinute(59_999), 60_000)
  assert.equal(nextMinute(60_000), 120_000)
})
