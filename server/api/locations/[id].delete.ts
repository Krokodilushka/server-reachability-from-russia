import { eq } from 'drizzle-orm'
import { requireAdmin } from '../../auth/admin.ts'
import { db } from '../../database/database.ts'
import { locations } from '../../database/schema.ts'
import { databaseConflict, routeId } from '../../http.ts'

export default defineEventHandler((event) => {
  requireAdmin(event)
  const id = routeId(getRouterParam(event, 'id'))
  try {
    db().delete(locations).where(eq(locations.id, id)).run()
  }
  catch (error) {
    databaseConflict(error)
  }
  return { ok: true }
})
