import { z } from 'zod'

export const IdentitySchema = z.number().int().positive()
export const Sha256Schema = z.string().trim().toLowerCase().regex(/^[a-f0-9]{64}$/, 'Use a 64-character SHA-256 digest')
export const ByteCountSchema = z.number().int().min(1).max(10_000_000)
export const FileMetadataSchema = z.object({ sha256: Sha256Schema, sizeBytes: ByteCountSchema })
export const TargetUrlSchema = z.string().trim().max(2048).url()

const NameSchema = z.string().trim().min(1).max(60).regex(/^[^\r\n]+$/)
const IdListSchema = z.array(IdentitySchema).max(45).refine(ids => new Set(ids).size === ids.length, 'Duplicate selections')

export const ProjectSchema = z.object({
  name: NameSchema,
  url: TargetUrlSchema,
  intervalMinutes: z.number().int().min(1).max(10_080),
  enabled: z.boolean(),
  expectedBytes: ByteCountSchema,
  expectedSha256: Sha256Schema,
  locationIds: IdListSchema.refine(ids => ids.length > 0, 'Select at least one probe location'),
  recipientIds: IdListSchema,
})

export const LocationSchema = z.object({
  name: NameSchema,
  country: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, 'Use a two-letter country code'),
  asn: z.number().int().positive().max(4_294_967_295).nullable(),
}).refine(location => location.country !== 'RU' || location.asn !== null, {
  path: ['asn'],
  message: 'A Russian probe needs a provider ASN',
})

export const RecipientSchema = z.object({
  name: NameSchema,
  chatId: z.string().trim().regex(/^-?\d{1,20}$|^@[A-Za-z0-9_]{5,32}$/, 'Use a Telegram chat ID or channel username'),
  threadId: IdentitySchema.nullable(),
})

export const SettingsSchema = z.object({
  geonodeUser: z.string().trim().regex(/^[a-zA-Z0-9._-]{0,140}$/).optional(),
  geonodePassword: z.string().max(512).optional(),
  telegramToken: z.string().trim().regex(/^(\d+:[a-zA-Z0-9_-]+)?$/).max(512).optional(),
})

export type ProjectInputType = z.infer<typeof ProjectSchema>
export type LocationInputType = z.infer<typeof LocationSchema>
export type RecipientInputType = z.infer<typeof RecipientSchema>
export type SettingsInputType = z.infer<typeof SettingsSchema>
