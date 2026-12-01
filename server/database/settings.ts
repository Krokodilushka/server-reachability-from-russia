import { eq } from 'drizzle-orm'
import type { SettingsInputType } from '../../shared/validation.ts'
import { db } from './database.ts'
import { settings } from './schema.ts'
import { decryptSecret, encryptSecret } from './secrets.ts'

function storedSettings() {
  return db().select().from(settings).where(eq(settings.id, 1)).get()
}

export function dashboardSettings() {
  const row = storedSettings()
  return {
    geonodeUser: row?.geonodeUser ?? '',
    hasGeonodePassword: Boolean(row?.geonodePassword),
    hasTelegramToken: Boolean(row?.telegramToken),
  }
}

export function monitoringCredentials() {
  const row = storedSettings()
  return {
    geonodeUser: row?.geonodeUser ?? '',
    geonodePassword: decryptSecret(row?.geonodePassword ?? ''),
    telegramToken: decryptSecret(row?.telegramToken ?? ''),
  }
}

export function saveSettings(input: SettingsInputType) {
  const current = storedSettings()
  const values = {
    geonodeUser: input.geonodeUser ?? current?.geonodeUser ?? '',
    geonodePassword: input.geonodePassword === undefined ? current?.geonodePassword ?? '' : encryptSecret(input.geonodePassword),
    telegramToken: input.telegramToken === undefined ? current?.telegramToken ?? '' : encryptSecret(input.telegramToken),
  }
  db().insert(settings).values({ id: 1, ...values }).onConflictDoUpdate({ target: settings.id, set: values }).run()
  return dashboardSettings()
}
