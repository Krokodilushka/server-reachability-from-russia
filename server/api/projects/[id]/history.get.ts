import { requireAdmin } from '../../../auth/admin.ts'
import { projectHistory } from '../../../database/projects.ts'
import { routeId } from '../../../http.ts'

export default defineEventHandler((event) => {
  requireAdmin(event)
  const projectId = routeId(getRouterParam(event, 'id'))
  const { before } = getQuery(event)
  return projectHistory(projectId, typeof before === 'string' ? routeId(before) : undefined)
})
