import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const settings = sqliteTable('settings', {
  id: integer().primaryKey(),
  geonodeUser: text().notNull().default(''),
  geonodePassword: text().notNull().default(''),
  telegramToken: text().notNull().default(''),
})

export const projects = sqliteTable('projects', {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull(),
  url: text().notNull(),
  intervalMinutes: integer().notNull(),
  enabled: integer({ mode: 'boolean' }).notNull(),
  expectedBytes: integer().notNull(),
  expectedSha256: text().notNull(),
  nextRunAt: integer().notNull(),
  revision: integer().notNull().default(1),
}, table => [index('projects_schedule').on(table.enabled, table.nextRunAt)])

export const locations = sqliteTable('probe_locations', {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull().unique(),
  country: text().notNull(),
  asn: integer(),
})

export const recipients = sqliteTable('telegram_recipients', {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull().unique(),
  chatId: text().notNull(),
  threadId: integer(),
})

export const projectLocations = sqliteTable('project_locations', {
  projectId: integer().notNull().references(() => projects.id, { onDelete: 'cascade' }),
  locationId: integer().notNull().references(() => locations.id, { onDelete: 'restrict' }),
}, table => [primaryKey({ columns: [table.projectId, table.locationId] })])

export const projectRecipients = sqliteTable('project_recipients', {
  projectId: integer().notNull().references(() => projects.id, { onDelete: 'cascade' }),
  recipientId: integer().notNull().references(() => recipients.id, { onDelete: 'restrict' }),
}, table => [primaryKey({ columns: [table.projectId, table.recipientId] })])

export const checkRuns = sqliteTable('check_runs', {
  id: integer().primaryKey({ autoIncrement: true }),
  projectId: integer().notNull().references(() => projects.id, { onDelete: 'cascade' }),
  targetUrl: text().notNull(),
  startedAt: integer().notNull(),
  finishedAt: integer().notNull(),
  russianPassed: integer().notNull(),
  russianTotal: integer().notNull(),
  foreignPassed: integer().notNull(),
  foreignTotal: integer().notNull(),
}, table => [index('check_runs_project').on(table.projectId, table.id), index('check_runs_retention').on(table.finishedAt)])

export const probeResults = sqliteTable('probe_results', {
  runId: integer().notNull().references(() => checkRuns.id, { onDelete: 'cascade' }),
  locationId: integer().notNull(),
  locationName: text().notNull(),
  country: text().notNull(),
  asn: integer(),
  success: integer({ mode: 'boolean' }).notNull(),
  error: text(),
  httpStatus: integer(),
  receivedBytes: integer().notNull(),
  durationMs: integer().notNull(),
}, table => [primaryKey({ columns: [table.runId, table.locationId] })])

export const passkeys = sqliteTable('passkeys', {
  id: text().primaryKey(),
  name: text().notNull(),
  publicKey: text().notNull(),
  counter: integer().notNull(),
  createdAt: integer().notNull(),
  lastUsedAt: integer(),
})

export const sessions = sqliteTable('admin_sessions', {
  id: text().primaryKey(),
  expiresAt: integer().notNull(),
})

export const authChallenges = sqliteTable('auth_challenges', {
  id: text().primaryKey(),
  purpose: text({ enum: ['setup', 'login', 'add'] }).notNull(),
  challenge: text().notNull(),
  sessionId: text().references(() => sessions.id, { onDelete: 'cascade' }),
  expiresAt: integer().notNull(),
})
