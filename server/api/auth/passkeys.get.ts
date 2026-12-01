import { listPasskeys, requireAdmin } from '../../auth/admin.ts'

export default defineEventHandler((event) => {
  requireAdmin(event)
  return listPasskeys()
})
