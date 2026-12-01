import type { H3Event } from 'h3'
import { createError, readBody } from 'h3'
import type { z } from 'zod'
import { IdentitySchema } from '../shared/validation.ts'

export function validated<OutputType>(schema: z.ZodType<OutputType>, value: unknown): OutputType {
  const parsed = schema.safeParse(value)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid input', message: parsed.error.issues[0]?.message ?? 'Invalid input' })
  }
  return parsed.data
}

export async function validatedBody<OutputType>(event: H3Event, schema: z.ZodType<OutputType>): Promise<OutputType> {
  const value: unknown = await readBody(event)
  return validated(schema, value)
}

export function routeId(value: string | undefined) {
  return validated(IdentitySchema, Number(value))
}

export function databaseConflict(error: unknown): never {
  if (error instanceof Error && /constraint failed/i.test(error.message)) {
    throw createError({ statusCode: 409, statusMessage: 'Name already in use or item used by a project' })
  }
  throw error
}
