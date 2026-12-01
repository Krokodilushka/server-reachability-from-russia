import { dashboardOrigin } from '../config.ts'
import { db } from '../database/database.ts'
import { CheckScheduler } from '../monitoring/scheduler.ts'

export default defineNitroPlugin((nitro) => {
  dashboardOrigin()
  db()
  const scheduler = new CheckScheduler()
  scheduler.start()
  nitro.hooks.hook('close', () => scheduler.close())
})
