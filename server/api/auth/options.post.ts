import { z } from 'zod'
import { AuthPurposeSchema } from '../../../shared/auth.ts'
import { authOptions } from '../../auth/admin.ts'
import { validatedBody } from '../../http.ts'

export default defineEventHandler(async (event) => {
  const { purpose } = await validatedBody(event, z.object({ purpose: AuthPurposeSchema }))
  return await authOptions(event, purpose)
})
