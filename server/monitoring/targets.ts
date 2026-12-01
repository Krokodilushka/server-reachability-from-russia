import { lookup } from 'node:dns'
import { isIP } from 'node:net'
import { createError } from 'h3'
import ipaddr from 'ipaddr.js'
import { Agent, request } from 'undici'
import { FileMetadataSchema } from '../../shared/validation.ts'

function isPublicIp(address: string): boolean {
  return ipaddr.isValid(address) && ipaddr.process(address).range() === 'unicast'
}

export function parseTargetUrl(value: string): URL {
  const url = new URL(value)
  const hostname = url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '')
  const domain = hostname.includes('.') && !hostname.endsWith('.local') && !hostname.endsWith('.localhost')
  if ((url.protocol !== 'http:' && url.protocol !== 'https:')
    || (url.port && url.port !== '80' && url.port !== '443')
    || url.username || url.password || url.hash
    || (isIP(hostname) ? !isPublicIp(hostname) : !domain)) {
    throw createError({ statusCode: 400, statusMessage: 'Use a public HTTP(S) URL on port 80 or 443' })
  }
  return url
}

const publicAgent = new Agent({
  connect: {
    lookup(hostname, options, callback) {
      lookup(hostname, { all: true }, (error, records) => {
        if (error) {
          callback(error, '', 0)
          return
        }
        const addresses = records.filter(record => isPublicIp(record.address))
        const first = addresses[0]
        if (!first) {
          callback(new Error('The hostname has no public address'), '', 0)
          return
        }
        if (options.all) {
          callback(null, addresses)
          return
        }
        callback(null, first.address, first.family)
      })
    },
  },
})

export async function fetchFileMetadata(value: string) {
  const url = new URL('metadata.json', parseTargetUrl(value))
  try {
    const response = await request(url, { dispatcher: publicAgent, signal: AbortSignal.timeout(10_000) })
    if (response.statusCode !== 200) {
      response.body.destroy()
      throw new Error('Metadata request did not return HTTP 200')
    }
    let bytes = 0
    const data: Buffer[] = []
    for await (const chunk of response.body) {
      if (!Buffer.isBuffer(chunk) || (bytes += chunk.length) > 4096) {
        throw new Error('Invalid metadata body')
      }
      data.push(chunk)
    }
    const json: unknown = JSON.parse(Buffer.concat(data).toString('utf8'))
    return FileMetadataSchema.parse(json)
  }
  catch {
    throw createError({ statusCode: 502, statusMessage: 'Could not read valid metadata.json beside the file' })
  }
}
