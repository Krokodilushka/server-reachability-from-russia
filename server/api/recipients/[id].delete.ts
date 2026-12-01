import { eq } from 'drizzle-orm'
import { requireAdmin } from '../../auth/admin.ts'
import { db } from '../../database/database.ts'
import { recipients } from '../../database/schema.ts'
import { databaseConflict, routeId } from '../../http.ts'

export default defineEventHandler((event) => {
  requireAdmin(event)
  const id = routeId(getRouterParam(event, 'id'))
  try {
    db().delete(recipients).where(eq(recipients.id, id)).run()
  }
  catch (error) {
    databaseConflict(error)
  }
  return { ok: true }
})
