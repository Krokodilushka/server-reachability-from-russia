import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt, lte } from 'drizzle-orm'
import { createError, deleteCookie, getCookie, setCookie } from 'h3'
import type { H3Event } from 'h3'
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server'
import type { AuthPurposeType, AuthResponseType, SavedPasskeyType } from '../../shared/auth.ts'
import { dashboardOrigin, localDevelopmentAccess } from '../config.ts'
import { db } from '../database/database.ts'
import { authChallenges, passkeys, sessions } from '../database/schema.ts'

const sessionCookie = 'reach_session'
const challengeCookie = 'reach_challenge'
const sessionLifetime = 7 * 24 * 60 * 60
const challengeLifetime = 300

function digest(value: string) {
  return createHash('sha256').update(value).digest('hex')
}

function randomToken() {
  return randomBytes(32).toString('base64url')
}

function storedToken(event: H3Event, name: string): string | null {
  const value = getCookie(event, name)
  return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? digest(value) : null
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: 'strict' as const,
    secure: dashboardOrigin().protocol === 'https:',
    path: '/',
    maxAge,
  }
}

function adminSession(event: H3Event): string | null {
  const id = storedToken(event, sessionCookie)
  if (!id) {
    return null
  }
  const row = db().select({ id: sessions.id }).from(sessions).where(and(eq(sessions.id, id), gt(sessions.expiresAt, Date.now()))).get()
  return row ? id : null
}

export function requirePasskeySession(event: H3Event): string {
  const id = adminSession(event)
  if (!id) {
    throw createError({ statusCode: 401, statusMessage: 'Sign in with a passkey' })
  }
  return id
}

export function requireAdmin(event: H3Event): void {
  if (!localDevelopmentAccess()) {
    requirePasskeySession(event)
  }
}

export function authStatus(event: H3Event) {
  const initialized = Boolean(db().select({ id: passkeys.id }).from(passkeys).limit(1).get())
  const developmentAccess = localDevelopmentAccess()
  return { initialized, developmentAccess, authenticated: developmentAccess || (initialized && Boolean(adminSession(event))) }
}

export function listPasskeys(): SavedPasskeyType[] {
  return db().select({ id: passkeys.id, name: passkeys.name, createdAt: passkeys.createdAt, lastUsedAt: passkeys.lastUsedAt })
    .from(passkeys).orderBy(passkeys.createdAt).all()
}

export async function authOptions(event: H3Event, purpose: AuthPurposeType) {
  const origin = dashboardOrigin()
  const rpID = origin.hostname
  const known = listPasskeys()
  const sessionId = purpose === 'add' ? requirePasskeySession(event) : null
  if (purpose === 'setup' && known.length) {
    throw createError({ statusCode: 409, statusMessage: 'Initial registration is closed' })
  }
  if (purpose === 'login' && !known.length) {
    throw createError({ statusCode: 409, statusMessage: 'Register the first passkey' })
  }

  const options = purpose === 'login'
    ? await generateAuthenticationOptions({ rpID, userVerification: 'required', timeout: 60_000 })
    : await generateRegistrationOptions({
        rpName: 'Server Reachability',
        rpID,
        userName: 'administrator',
        userID: new TextEncoder().encode('reachability-administrator-v1'),
        attestationType: 'none',
        excludeCredentials: known.map(key => ({ id: key.id })),
        authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
        timeout: 60_000,
      })

  const token = randomToken()
  const now = Date.now()
  db().transaction((transaction) => {
    transaction.delete(authChallenges).where(lte(authChallenges.expiresAt, now)).run()
    transaction.delete(sessions).where(lte(sessions.expiresAt, now)).run()
    transaction.insert(authChallenges).values({
      id: digest(token),
      purpose,
      challenge: options.challenge,
      sessionId,
      expiresAt: now + challengeLifetime * 1000,
    }).run()
  })
  setCookie(event, challengeCookie, token, cookieOptions(challengeLifetime))
  return options
}

export async function verifyPasskey(event: H3Event, input: AuthResponseType) {
  const challengeId = storedToken(event, challengeCookie)
  const sessionId = input.purpose === 'add' ? requirePasskeySession(event) : null
  if (!challengeId) {
    throw createError({ statusCode: 400, statusMessage: 'Start a new passkey request' })
  }
  const challenge = db().delete(authChallenges).where(eq(authChallenges.id, challengeId)).returning().get()
  deleteCookie(event, challengeCookie, { path: '/' })
  if (!challenge || challenge.purpose !== input.purpose || challenge.expiresAt <= Date.now() || challenge.sessionId !== sessionId) {
    throw createError({ statusCode: 400, statusMessage: 'Start a new passkey request' })
  }
  const origin = dashboardOrigin()
  const expected = {
    expectedChallenge: challenge.challenge,
    expectedOrigin: origin.origin,
    expectedRPID: origin.hostname,
    requireUserVerification: true,
  }
  const token = randomToken()
  const newSession = { id: digest(token), expiresAt: Date.now() + sessionLifetime * 1000 }

  if (input.purpose === 'login') {
    const stored = db().select().from(passkeys).where(eq(passkeys.id, input.credential.id)).get()
    if (!stored) {
      throw createError({ statusCode: 401, statusMessage: 'Unknown passkey' })
    }
    const result = await verifyAuthenticationResponse({
      ...expected,
      response: input.credential,
      credential: { id: stored.id, publicKey: Buffer.from(stored.publicKey, 'base64url'), counter: stored.counter },
    }).catch(() => null)
    if (!result?.verified) {
      throw createError({ statusCode: 401, statusMessage: 'Passkey verification failed' })
    }
    db().transaction((transaction) => {
      const current = transaction.update(passkeys).set({ counter: result.authenticationInfo.newCounter, lastUsedAt: Date.now() })
        .where(and(eq(passkeys.id, stored.id), eq(passkeys.counter, stored.counter), eq(passkeys.publicKey, stored.publicKey))).run()
      if (!current.changes) {
        throw createError({ statusCode: 409, statusMessage: 'Passkey changed. Start a new sign-in' })
      }
      transaction.insert(sessions).values(newSession).run()
    })
  }
  else {
    const result = await verifyRegistrationResponse({ ...expected, response: input.credential }).catch(() => null)
    if (!result?.verified || !result.registrationInfo) {
      throw createError({ statusCode: 400, statusMessage: 'Passkey registration could not be verified' })
    }
    const credential = result.registrationInfo.credential
    db().transaction((transaction) => {
      if (input.purpose === 'setup' && transaction.select({ id: passkeys.id }).from(passkeys).limit(1).get()) {
        throw createError({ statusCode: 409, statusMessage: 'Initial registration is closed' })
      }
      if (sessionId && !transaction.select({ id: sessions.id }).from(sessions)
        .where(and(eq(sessions.id, sessionId), gt(sessions.expiresAt, Date.now()))).get()) {
        throw createError({ statusCode: 401, statusMessage: 'Sign in again' })
      }
      transaction.insert(passkeys).values({
        id: credential.id,
        name: input.name,
        publicKey: Buffer.from(credential.publicKey).toString('base64url'),
        counter: credential.counter,
        createdAt: Date.now(),
      }).run()
      if (input.purpose === 'setup') {
        transaction.insert(sessions).values(newSession).run()
      }
    })
  }
  if (input.purpose !== 'add') {
    setCookie(event, sessionCookie, token, cookieOptions(sessionLifetime))
  }
  return { authenticated: true, initialized: true }
}

export function signOut(event: H3Event) {
  const id = storedToken(event, sessionCookie)
  if (id) {
    db().delete(sessions).where(eq(sessions.id, id)).run()
  }
  deleteCookie(event, sessionCookie, { path: '/' })
  deleteCookie(event, challengeCookie, { path: '/' })
  return { ok: true }
}

export function removePasskey(id: string) {
  db().transaction((transaction) => {
    if (transaction.select({ id: passkeys.id }).from(passkeys).limit(2).all().length < 2) {
      throw createError({ statusCode: 409, statusMessage: 'Keep at least one passkey' })
    }
    transaction.delete(passkeys).where(eq(passkeys.id, id)).run()
  })
}
