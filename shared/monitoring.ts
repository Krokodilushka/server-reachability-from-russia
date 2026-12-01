import type { LocationInputType, ProjectInputType, RecipientInputType } from './validation.ts'

export type ProbeLocationType = LocationInputType & { id: number }
export type TelegramRecipientType = RecipientInputType & { id: number }

export type ProbeResultType = {
  locationId: number
  locationName: string
  country: string
  asn: number | null
  success: boolean
  error: string | null
  httpStatus: number | null
  receivedBytes: number
  durationMs: number
}

export type AvailabilityType = {
  russianPassed: number
  russianTotal: number
  foreignPassed: number
  foreignTotal: number
}

export type CheckRunType = AvailabilityType & {
  id: number
  targetUrl: string
  startedAt: number
  finishedAt: number
  results: ProbeResultType[]
}

export type ProjectType = ProjectInputType & {
  id: number
  nextRunAt: number
  lastRun: CheckRunType | null
}

export type DashboardType = {
  projects: ProjectType[]
  locations: ProbeLocationType[]
  recipients: TelegramRecipientType[]
  settings: {
    geonodeUser: string
    hasGeonodePassword: boolean
    hasTelegramToken: boolean
  }
}

export function summarizeAvailability(results: ProbeResultType[]): AvailabilityType {
  const russian = results.filter(result => result.country === 'RU')
  const foreign = results.filter(result => result.country !== 'RU')
  return {
    russianPassed: russian.filter(result => result.success).length,
    russianTotal: russian.length,
    foreignPassed: foreign.filter(result => result.success).length,
    foreignTotal: foreign.length,
  }
}

export function telegramFailureMessage(target: string, results: ProbeResultType[]): string | null {
  const failures = results.filter(result => !result.success)
  if (failures.length === 0) {
    return null
  }
  const url = new URL(target)
  const port = url.port || (url.protocol === 'https:' ? '443' : '80')
  const availability = summarizeAvailability(results)
  const russian = availability.russianPassed + '/' + availability.russianTotal
  const foreign = availability.foreignPassed + '/' + availability.foreignTotal
  return [
    url.hostname + ':' + port + ' недоступен',
    failures.map(result => result.locationName).join(', '),
    'Доступность ру ' + russian + ', другие: ' + foreign,
  ].join('\n')
}
