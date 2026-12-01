import { z } from 'zod'

const EncodedSchema = z.string().min(1).max(100_000).regex(/^[A-Za-z0-9_-]+$/)
const CredentialBaseSchema = z.object({
  id: EncodedSchema,
  rawId: EncodedSchema,
  type: z.literal('public-key'),
  clientExtensionResults: z.object({}),
})

const RegistrationCredentialSchema = CredentialBaseSchema.extend({
  response: z.object({ attestationObject: EncodedSchema, clientDataJSON: EncodedSchema }),
})

const AuthenticationCredentialSchema = CredentialBaseSchema.extend({
  response: z.object({
    clientDataJSON: EncodedSchema,
    authenticatorData: EncodedSchema,
    signature: EncodedSchema,
    userHandle: EncodedSchema.optional(),
  }),
})

export const AuthPurposeSchema = z.enum(['setup', 'login', 'add'])
export const PasskeyNameSchema = z.string().trim().min(1).max(60)
export const AuthResponseSchema = z.discriminatedUnion('purpose', [
  z.object({ purpose: z.literal('login'), credential: AuthenticationCredentialSchema }),
  z.object({ purpose: z.literal('setup'), credential: RegistrationCredentialSchema, name: PasskeyNameSchema }),
  z.object({ purpose: z.literal('add'), credential: RegistrationCredentialSchema, name: PasskeyNameSchema }),
])

export type AuthPurposeType = z.infer<typeof AuthPurposeSchema>
export type AuthResponseType = z.infer<typeof AuthResponseSchema>
export type SavedPasskeyType = { id: string, name: string, createdAt: number, lastUsedAt: number | null }
