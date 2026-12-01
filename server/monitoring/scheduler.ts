import { telegramFailureMessage } from '../../shared/monitoring.ts'
import type { ProbeLocationType, ProbeResultType } from '../../shared/monitoring.ts'
import { activeProject, dueProjects, expireHistory, recordCheck, selectedRecipients } from '../database/projects.ts'
import { monitoringCredentials } from '../database/settings.ts'
import { probeGeonode } from './download.ts'
import { sendTelegram } from './telegram.ts'
import { nextMinute } from './time.ts'

function failedProxy(location: ProbeLocationType): ProbeResultType {
  return {
    locationId: location.id,
    locationName: location.name,
    country: location.country,
    asn: location.asn,
    success: false,
    error: 'Proxy request failed',
    httpStatus: null,
    receivedBytes: 0,
    durationMs: 0,
  }
}

export class CheckScheduler {
  private _timer: ReturnType<typeof setTimeout> | undefined
  private _activePass: Promise<void> | undefined
  private _closed = false

  start() {
    this._schedule()
  }

  async close() {
    this._closed = true
    clearTimeout(this._timer)
    await this._activePass
  }

  private _schedule() {
    const boundary = nextMinute(Date.now())
    this._timer = setTimeout(() => {
      if (this._closed) {
        return
      }
      this._schedule()
      if (!this._activePass) {
        this._activePass = this._runPass(boundary).catch(() => {
          console.error('The monitoring pass failed')
        }).finally(() => {
          this._activePass = undefined
        })
      }
    }, Math.max(0, boundary - Date.now()))
    this._timer.unref()
  }

  private async _runPass(boundary: number) {
    expireHistory(boundary)
    const credentials = monitoringCredentials()
    if (!credentials.geonodeUser || !credentials.geonodePassword) {
      return
    }
    for (const candidate of dueProjects(boundary)) {
      if (this._closed) {
        return
      }
      const project = activeProject(candidate.id, boundary)
      if (!project || project.locations.length === 0) {
        continue
      }
      try {
        const startedAt = Date.now()
        const results = await Promise.all(project.locations.map(location =>
          probeGeonode(project, location, credentials.geonodeUser, credentials.geonodePassword).catch(() => failedProxy(location)),
        ))
        if (!recordCheck(project, startedAt, results)) {
          continue
        }
        const message = telegramFailureMessage(project.name, results)
        if (message && credentials.telegramToken) {
          await Promise.all(selectedRecipients(project.id).map(recipient =>
            sendTelegram(credentials.telegramToken, recipient, message).catch(() => {
              console.warn('Telegram delivery failed', { projectId: project.id, recipientId: recipient.id })
            }),
          ))
        }
      }
      catch {
        console.error('Project check could not be saved', { projectId: candidate.id })
      }
    }
  }
}
