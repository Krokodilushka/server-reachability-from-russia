import { z } from 'zod'
import type { RecipientInputType } from '../../shared/validation.ts'

const TelegramResponseSchema = z.object({ ok: z.boolean() })

export async function sendTelegram(token: string, recipient: RecipientInputType, text: string): Promise<void> {
  let success = false
  try {
    const response = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        chat_id: recipient.chatId,
        message_thread_id: recipient.threadId ?? undefined,
        text,
      }),
    })
    const value: unknown = await response.json()
    success = response.ok && TelegramResponseSchema.safeParse(value).data?.ok === true
  }
  catch {
    // Keep bot credentials out of errors and logs.
  }
  if (!success) {
    throw new Error('Telegram did not accept the message')
  }
}
