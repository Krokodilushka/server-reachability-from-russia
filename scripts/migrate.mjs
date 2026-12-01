import { db } from '../server/database/database.ts'

db()
console.info('SQLite migrations applied.')
