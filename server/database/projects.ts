import { and, asc, desc, eq, inArray, lt, lte } from 'drizzle-orm'
import { createError } from 'h3'
import { summarizeAvailability } from '../../shared/monitoring.ts'
import type { CheckRunType, DashboardType, ProbeResultType, ProjectType } from '../../shared/monitoring.ts'
import type { ProjectInputType } from '../../shared/validation.ts'
import { nextMinute } from '../monitoring/time.ts'
import { db } from './database.ts'
import { checkRuns, locations, probeResults, projectLocations, projectRecipients, projects, recipients } from './schema.ts'
import { dashboardSettings } from './settings.ts'

type ProjectRowType = typeof projects.$inferSelect
type RunRowType = typeof checkRuns.$inferSelect

function selectedLocations(projectId: number) {
  return db().select({ location: locations }).from(projectLocations)
    .innerJoin(locations, eq(projectLocations.locationId, locations.id))
    .where(eq(projectLocations.projectId, projectId))
    .orderBy(asc(locations.id)).all().map(row => row.location)
}

export function selectedRecipients(projectId: number) {
  return db().select({ recipient: recipients }).from(projectRecipients)
    .innerJoin(recipients, eq(projectRecipients.recipientId, recipients.id))
    .where(eq(projectRecipients.projectId, projectId))
    .orderBy(asc(recipients.id)).all().map(row => row.recipient)
}

function runDetails(run: RunRowType): CheckRunType {
  const results = db().select().from(probeResults).where(eq(probeResults.runId, run.id))
    .orderBy(asc(probeResults.locationId)).all()
  return {
    id: run.id,
    targetUrl: run.targetUrl,
    startedAt: run.startedAt,
    finishedAt: run.finishedAt,
    russianPassed: run.russianPassed,
    russianTotal: run.russianTotal,
    foreignPassed: run.foreignPassed,
    foreignTotal: run.foreignTotal,
    results,
  }
}

export function dashboard(): DashboardType {
  const projectRows = db().select().from(projects).orderBy(asc(projects.name)).all()
  return {
    projects: projectRows.map((project): ProjectType => {
      const lastRun = db().select().from(checkRuns).where(and(eq(checkRuns.projectId, project.id), eq(checkRuns.targetUrl, project.url)))
        .orderBy(desc(checkRuns.id)).limit(1).get()
      return {
        ...project,
        locationIds: selectedLocations(project.id).map(location => location.id),
        recipientIds: selectedRecipients(project.id).map(recipient => recipient.id),
        lastRun: lastRun ? runDetails(lastRun) : null,
      }
    }),
    locations: db().select().from(locations).orderBy(asc(locations.name)).all(),
    recipients: db().select().from(recipients).orderBy(asc(recipients.name)).all(),
    settings: dashboardSettings(),
  }
}

export function projectHistory(projectId: number, before?: number): CheckRunType[] {
  const condition = before === undefined
    ? eq(checkRuns.projectId, projectId)
    : and(eq(checkRuns.projectId, projectId), lt(checkRuns.id, before))
  return db().select().from(checkRuns).where(condition).orderBy(desc(checkRuns.id)).limit(25).all().map(runDetails)
}

export function saveProject(input: ProjectInputType, projectId?: number): number {
  return db().transaction((transaction) => {
    const { locationIds, recipientIds, ...fields } = input
    if (transaction.select({ id: locations.id }).from(locations).where(inArray(locations.id, locationIds)).all().length !== locationIds.length) {
      throw createError({ statusCode: 400, statusMessage: 'A selected probe location no longer exists' })
    }
    if (recipientIds.length > 0) {
      const found = transaction.select({ id: recipients.id }).from(recipients).where(inArray(recipients.id, recipientIds)).all()
      if (found.length !== recipientIds.length) {
        throw createError({ statusCode: 400, statusMessage: 'A selected Telegram recipient no longer exists' })
      }
    }
    const values = { ...fields, nextRunAt: nextMinute(Date.now()) }
    let id: number
    if (projectId === undefined) {
      const inserted = transaction.insert(projects).values(values).returning({ id: projects.id }).get()
      if (!inserted) {
        throw new Error('Project insert returned no row')
      }
      id = inserted.id
    }
    else {
      const current = transaction.select({ revision: projects.revision }).from(projects).where(eq(projects.id, projectId)).get()
      if (!current) {
        throw createError({ statusCode: 404, statusMessage: 'Project not found' })
      }
      id = projectId
      transaction.update(projects).set({ ...values, revision: current.revision + 1 }).where(eq(projects.id, id)).run()
      transaction.delete(projectLocations).where(eq(projectLocations.projectId, id)).run()
      transaction.delete(projectRecipients).where(eq(projectRecipients.projectId, id)).run()
    }
    transaction.insert(projectLocations).values(locationIds.map(locationId => ({ projectId: id, locationId }))).run()
    if (recipientIds.length > 0) {
      transaction.insert(projectRecipients).values(recipientIds.map(recipientId => ({ projectId: id, recipientId }))).run()
    }
    return id
  })
}

export function dueProjects(boundary: number) {
  return db().select().from(projects).where(and(eq(projects.enabled, true), lte(projects.nextRunAt, boundary)))
    .orderBy(asc(projects.nextRunAt), asc(projects.id)).all()
}

export function activeProject(id: number, boundary: number) {
  const project = db().select().from(projects)
    .where(and(eq(projects.id, id), eq(projects.enabled, true), lte(projects.nextRunAt, boundary))).get()
  return project ? { ...project, locations: selectedLocations(id) } : null
}

export function recordCheck(project: ProjectRowType, startedAt: number, results: ProbeResultType[]): boolean {
  return db().transaction((transaction) => {
    const condition = and(eq(projects.id, project.id), eq(projects.revision, project.revision), eq(projects.enabled, true))
    if (!transaction.select({ id: projects.id }).from(projects).where(condition).get()) {
      return false
    }
    const now = Date.now()
    const run = transaction.insert(checkRuns).values({
      projectId: project.id,
      targetUrl: project.url,
      startedAt,
      finishedAt: now,
      ...summarizeAvailability(results),
    }).returning({ id: checkRuns.id }).get()
    if (!run) {
      throw new Error('Check run insert returned no row')
    }
    transaction.insert(probeResults).values(results.map(result => ({ runId: run.id, ...result }))).run()
    const nextRunAt = nextMinute(startedAt) + (project.intervalMinutes - 1) * 60_000
    transaction.update(projects).set({ nextRunAt }).where(and(condition, eq(projects.nextRunAt, project.nextRunAt))).run()
    return true
  })
}

export function expireHistory(now: number) {
  db().delete(checkRuns).where(lt(checkRuns.finishedAt, now - 30 * 24 * 60 * 60_000)).run()
}
