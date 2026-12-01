import { authStatus } from '../../auth/admin.ts'

export default defineEventHandler(event => authStatus(event))
