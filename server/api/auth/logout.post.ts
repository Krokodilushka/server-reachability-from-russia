import { signOut } from '../../auth/admin.ts'

export default defineEventHandler(event => signOut(event))
