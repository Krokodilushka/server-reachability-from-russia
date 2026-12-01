import { removePasskey, requireAdmin } from '../../../auth/admin.ts'

export default defineEventHandler((event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Passkey ID required' })
  }
  removePasskey(id)
  return { ok: true }
})
