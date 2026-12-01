import { ProjectSchema } from '../../../shared/validation.ts'
import { requireAdmin } from '../../auth/admin.ts'
import { saveProject } from '../../database/projects.ts'
import { routeId, validatedBody } from '../../http.ts'
import { parseTargetUrl } from '../../monitoring/targets.ts'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const project = await validatedBody(event, ProjectSchema)
  return { id: saveProject({ ...project, url: parseTargetUrl(project.url).href }, routeId(getRouterParam(event, 'id'))) }
})
