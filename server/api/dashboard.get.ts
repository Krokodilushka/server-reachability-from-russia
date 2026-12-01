import { requireAdmin } from '../auth/admin.ts'
import { dashboard } from '../database/projects.ts'

export default defineEventHandler((event) => {
  requireAdmin(event)
  return dashboard()
})
