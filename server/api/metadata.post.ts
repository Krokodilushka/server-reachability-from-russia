import { z } from 'zod'
import { TargetUrlSchema } from '../../shared/validation.ts'
import { requireAdmin } from '../auth/admin.ts'
import { validatedBody } from '../http.ts'
import { fetchFileMetadata } from '../monitoring/targets.ts'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const { url } = await validatedBody(event, z.object({ url: TargetUrlSchema }))
  return await fetchFileMetadata(url)
})
