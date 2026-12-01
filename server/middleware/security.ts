import { dashboardOrigin } from '../config.ts'

export default defineEventHandler((event) => {
  if (event.path.startsWith('/api/') && event.method !== 'GET' && event.method !== 'HEAD') {
    if (getHeader(event, 'origin') !== dashboardOrigin().origin) {
      throw createError({ statusCode: 403, statusMessage: 'Request origin does not match the dashboard' })
    }
  }
})
