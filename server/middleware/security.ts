import { dashboardOrigin, isLoopbackHostname, localDevelopmentAccess } from '../config.ts'

export default defineEventHandler((event) => {
  if (!event.path.startsWith('/api/') || event.method === 'GET' || event.method === 'HEAD') {
    return
  }
  const localDevelopment = localDevelopmentAccess()
  const expected = localDevelopment
    ? getRequestURL(event, { xForwardedHost: false, xForwardedProto: false })
    : dashboardOrigin()
  if (getHeader(event, 'origin') !== expected.origin || (localDevelopment && !isLoopbackHostname(expected.hostname))) {
    throw createError({ statusCode: 403, statusMessage: 'Request origin does not match the dashboard' })
  }
})
