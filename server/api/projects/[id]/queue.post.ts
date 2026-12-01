import { and, eq } from 'drizzle-orm'
import { requireAdmin } from '../../../auth/admin.ts'
import { db } from '../../../database/database.ts'
import { projects } from '../../../database/schema.ts'
import { routeId } from '../../../http.ts'
import { nextMinute } from '../../../monitoring/time.ts'

export default defineEventHandler((event) => {
  requireAdmin(event)
  const id = routeId(getRouterParam(event, 'id'))
  const nextRunAt = nextMinute(Date.now())
  const changed = db().update(projects).set({ nextRunAt }).where(and(eq(projects.id, id), eq(projects.enabled, true))).run()
  if (!changed.changes) {
    throw createError({ statusCode: 409, statusMessage: 'Enable the project before queuing a check' })
  }
  return { nextRunAt }
})
