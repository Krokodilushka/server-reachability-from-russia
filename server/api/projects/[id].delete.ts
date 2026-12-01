import { eq } from 'drizzle-orm'
import { requireAdmin } from '../../auth/admin.ts'
import { db } from '../../database/database.ts'
import { projects } from '../../database/schema.ts'
import { routeId } from '../../http.ts'

export default defineEventHandler((event) => {
  requireAdmin(event)
  const id = routeId(getRouterParam(event, 'id'))
  db().delete(projects).where(eq(projects.id, id)).run()
  return { ok: true }
})
