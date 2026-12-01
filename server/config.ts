import { resolve } from 'node:path'

export function dataDirectory(): string {
  return resolve(process.env.DATA_DIR ?? '.data/app')
}

export function isLoopbackHostname(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1'
}

export function dashboardOrigin(): URL {
  const value = process.env.APP_ORIGIN || (process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : '')
  if (!value) {
    throw new Error('APP_ORIGIN must be the public HTTPS origin of the dashboard')
  }
  const url = new URL(value)
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && isLoopbackHostname(url.hostname)))
    || url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
    throw new Error('APP_ORIGIN must be an HTTPS origin or a local HTTP origin')
  }
  return url
}

export function localDevelopmentAccess(): boolean {
  return import.meta.dev && isLoopbackHostname(dashboardOrigin().hostname)
}
