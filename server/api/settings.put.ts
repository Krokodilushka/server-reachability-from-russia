import { SettingsSchema } from '../../shared/validation.ts'
import { requireAdmin } from '../auth/admin.ts'
import { saveSettings } from '../database/settings.ts'
import { validatedBody } from '../http.ts'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  return saveSettings(await validatedBody(event, SettingsSchema))
})
