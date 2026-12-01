import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const path = resolve(process.env.DATA_DIR ?? '.data/app', 'monitor.sqlite')
if (!existsSync(path)) {
  throw new Error('The monitor database does not exist')
}
const database = new DatabaseSync(path)
database.exec('PRAGMA busy_timeout = 5000; BEGIN IMMEDIATE')
try {
  database.exec('DELETE FROM auth_challenges; DELETE FROM admin_sessions; DELETE FROM passkeys; COMMIT')
}
catch (error) {
  database.exec('ROLLBACK')
  throw error
}
finally {
  database.close()
}
console.info('Passkeys and sessions cleared. Initial setup is open.')
