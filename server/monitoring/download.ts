import { createHash } from 'node:crypto'
import { performance } from 'node:perf_hooks'
import { ProxyAgent, request } from 'undici'
import type { Dispatcher } from 'undici'
import type { ProbeLocationType, ProbeResultType } from '../../shared/monitoring.ts'

type DownloadSpecType = { url: string, expectedBytes: number, expectedSha256: string }

function describeError(error: unknown): string {
  if (error instanceof Error) {
    const status = /Proxy response \((\d{3})\)/.exec(error.message)?.[1]
    if (status === '465') {
      return 'Geonode 465: no proxy in this location'
    }
    if (status) {
      return 'Geonode proxy returned ' + status
    }
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      return 'Download timed out'
    }
  }
  return 'Connection or download failed'
}

export function geonodeUsername(base: string, location: ProbeLocationType): string {
  const asn = location.asn === null ? '' : '-asn-' + location.asn
  return base + '-type-residential-country-' + location.country.toLowerCase() + asn + '-strict-on'
}

export async function downloadFile(project: DownloadSpecType, location: ProbeLocationType, dispatcher: Dispatcher): Promise<ProbeResultType> {
  const started = performance.now()
  let receivedBytes = 0
  let httpStatus: number | null = null
  let error: string | null = null
  try {
    const response = await request(project.url, {
      dispatcher,
      method: 'GET',
      headers: { 'accept-encoding': 'identity' },
      signal: AbortSignal.timeout(20_000),
    })
    httpStatus = response.statusCode
    const encoding = response.headers['content-encoding']
    if (httpStatus !== 200 || (encoding && encoding !== 'identity')) {
      response.body.destroy()
      error = httpStatus !== 200 ? 'HTTP ' + httpStatus : 'Response was compressed'
    }
    else {
      const digest = createHash('sha256')
      for await (const chunk of response.body) {
        if (!Buffer.isBuffer(chunk)) {
          throw new Error('Unexpected non-binary response')
        }
        receivedBytes += chunk.length
        if (receivedBytes > project.expectedBytes) {
          break
        }
        digest.update(chunk)
      }
      if (receivedBytes !== project.expectedBytes) {
        error = 'Unexpected file size'
      }
      else if (digest.digest('hex') !== project.expectedSha256) {
        error = 'SHA-256 mismatch'
      }
    }
  }
  catch (cause) {
    error = describeError(cause)
  }
  return {
    locationId: location.id,
    locationName: location.name,
    country: location.country,
    asn: location.asn,
    receivedBytes,
    httpStatus,
    error,
    success: error === null,
    durationMs: Math.round(performance.now() - started),
  }
}

export async function probeGeonode(
  project: DownloadSpecType,
  location: ProbeLocationType,
  username: string,
  password: string,
): Promise<ProbeResultType> {
  const token = 'Basic ' + Buffer.from(geonodeUsername(username, location) + ':' + password).toString('base64')
  const dispatcher = new ProxyAgent({ uri: 'http://proxy.geonode.io:9000', token })
  try {
    return await downloadFile(project, location, dispatcher)
  }
  finally {
    await dispatcher.destroy()
  }
}
