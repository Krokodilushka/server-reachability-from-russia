import { eq } from 'drizzle-orm'
import { RecipientSchema } from '../../../shared/validation.ts'
import { requireAdmin } from '../../auth/admin.ts'
import { db } from '../../database/database.ts'
import { recipients } from '../../database/schema.ts'
import { databaseConflict, routeId, validatedBody } from '../../http.ts'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = routeId(getRouterParam(event, 'id'))
  const input = await validatedBody(event, RecipientSchema)
  try {
    const updated = db().update(recipients).set(input).where(eq(recipients.id, id)).returning().get()
    if (!updated) {
      throw createError({ statusCode: 404, statusMessage: 'Telegram recipient not found' })
    }
    return updated
  }
  catch (error) {
    return databaseConflict(error)
  }
})
