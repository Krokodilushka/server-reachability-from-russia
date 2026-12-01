import { eq } from 'drizzle-orm'
import { requireAdmin } from '../../../auth/admin.ts'
import { db } from '../../../database/database.ts'
import { recipients } from '../../../database/schema.ts'
import { monitoringCredentials } from '../../../database/settings.ts'
import { routeId } from '../../../http.ts'
import { sendTelegram } from '../../../monitoring/telegram.ts'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = routeId(getRouterParam(event, 'id'))
  const recipient = db().select().from(recipients).where(eq(recipients.id, id)).get()
  if (!recipient) {
    throw createError({ statusCode: 404, statusMessage: 'Telegram recipient not found' })
  }
  const { telegramToken } = monitoringCredentials()
  if (!telegramToken) {
    throw createError({ statusCode: 409, statusMessage: 'Save a Telegram bot token first' })
  }
  try {
    await sendTelegram(telegramToken, recipient, 'Server Reachability test notification')
  }
  catch {
    throw createError({ statusCode: 502, statusMessage: 'Telegram rejected the test message' })
  }
  return { ok: true }
})
