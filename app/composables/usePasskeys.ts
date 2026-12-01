import { startAuthentication, startRegistration } from '@simplewebauthn/browser'
import type { PublicKeyCredentialCreationOptionsJSON, PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser'
import type { AuthPurposeType } from '../../shared/auth.ts'

export function usePasskeys() {
  async function authenticate(purpose: AuthPurposeType, name = 'Administrator passkey') {
    if (purpose === 'login') {
      const optionsJSON = await $fetch<PublicKeyCredentialRequestOptionsJSON>('/api/auth/options', { method: 'POST', body: { purpose } })
      const credential = await startAuthentication({ optionsJSON })
      return await $fetch('/api/auth/verify', { method: 'POST', body: { purpose, credential } })
    }
    const optionsJSON = await $fetch<PublicKeyCredentialCreationOptionsJSON>('/api/auth/options', { method: 'POST', body: { purpose } })
    const credential = await startRegistration({ optionsJSON })
    return await $fetch('/api/auth/verify', { method: 'POST', body: { purpose, credential, name } })
  }
  return { authenticate }
}
