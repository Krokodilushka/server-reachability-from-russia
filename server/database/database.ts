import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { drizzle } from 'drizzle-orm/node-sqlite'
import { migrate } from 'drizzle-orm/node-sqlite/migrator'
import { dataDirectory } from '../config.ts'

function openDatabase() {
  const directory = dataDirectory()
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const client = new DatabaseSync(join(directory, 'monitor.sqlite'))
  client.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON')
  const database = drizzle({ client })
  migrate(database, { migrationsFolder: resolve('drizzle') })
  return database
}

let database: ReturnType<typeof openDatabase> | undefined

export function db() {
  database ??= openDatabase()
  return database
}
