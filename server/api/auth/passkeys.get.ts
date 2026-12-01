import { listPasskeys, requirePasskeySession } from '../../auth/admin.ts'

export default defineEventHandler((event) => {
  requirePasskeySession(event)
  return listPasskeys()
})
