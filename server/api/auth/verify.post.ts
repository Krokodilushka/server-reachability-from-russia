import { AuthResponseSchema } from '../../../shared/auth.ts'
import { verifyPasskey } from '../../auth/admin.ts'
import { validatedBody } from '../../http.ts'

export default defineEventHandler(async (event) => {
  return await verifyPasskey(event, await validatedBody(event, AuthResponseSchema))
})
