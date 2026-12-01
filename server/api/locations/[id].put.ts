import { eq } from 'drizzle-orm'
import { LocationSchema } from '../../../shared/validation.ts'
import { requireAdmin } from '../../auth/admin.ts'
import { db } from '../../database/database.ts'
import { locations } from '../../database/schema.ts'
import { databaseConflict, routeId, validatedBody } from '../../http.ts'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = routeId(getRouterParam(event, 'id'))
  const input = await validatedBody(event, LocationSchema)
  try {
    const updated = db().update(locations).set(input).where(eq(locations.id, id)).returning().get()
    if (!updated) {
      throw createError({ statusCode: 404, statusMessage: 'Probe location not found' })
    }
    return updated
  }
  catch (error) {
    return databaseConflict(error)
  }
})
