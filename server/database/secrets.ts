import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { dataDirectory } from '../config.ts'

let cachedKey: Buffer | undefined

function loadKey(): Buffer {
  if (cachedKey) {
    return cachedKey
  }
  const directory = dataDirectory()
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const path = join(directory, 'credentials.key')
  try {
    writeFileSync(path, randomBytes(32), { flag: 'wx', mode: 0o600 })
  }
  catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST')) {
      throw error
    }
  }
  const key = readFileSync(path)
  if (key.length !== 32) {
    throw new Error('Invalid credentials.key')
  }
  cachedKey = key
  return key
}

export function encryptSecret(value: string): string {
  if (!value) {
    return ''
  }
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', loadKey(), nonce)
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
  return Buffer.concat([nonce, cipher.getAuthTag(), encrypted]).toString('base64url')
}

export function decryptSecret(value: string): string {
  if (!value) {
    return ''
  }
  const encrypted = Buffer.from(value, 'base64url')
  if (encrypted.length <= 28) {
    throw new Error('Invalid encrypted credential')
  }
  const decipher = createDecipheriv('aes-256-gcm', loadKey(), encrypted.subarray(0, 12))
  decipher.setAuthTag(encrypted.subarray(12, 28))
  return Buffer.concat([decipher.update(encrypted.subarray(28)), decipher.final()]).toString('utf8')
}
