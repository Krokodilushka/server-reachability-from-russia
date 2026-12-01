import { RecipientSchema } from '../../../shared/validation.ts'
import { requireAdmin } from '../../auth/admin.ts'
import { db } from '../../database/database.ts'
import { recipients } from '../../database/schema.ts'
import { databaseConflict, validatedBody } from '../../http.ts'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const input = await validatedBody(event, RecipientSchema)
  try {
    return db().insert(recipients).values(input).returning().get()
  }
  catch (error) {
    return databaseConflict(error)
  }
})
