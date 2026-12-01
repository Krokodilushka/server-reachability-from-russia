import { z } from 'zod'

const RequestErrorSchema = z.object({
  statusMessage: z.string().optional(),
  data: z.object({ message: z.string().optional(), statusMessage: z.string().optional() }).optional(),
  message: z.string().optional(),
})

export function useOperation() {
  const pending = ref(false)
  const feedback = ref('')
  const failed = ref(false)

  async function perform(action: () => Promise<void>, success = '') {
    if (pending.value) {
      return
    }
    pending.value = true
    feedback.value = ''
    failed.value = false
    try {
      await action()
      feedback.value = success
    }
    catch (error) {
      const requestError = RequestErrorSchema.safeParse(error).data
      failed.value = true
      feedback.value = requestError?.data?.message || requestError?.data?.statusMessage
        || requestError?.statusMessage || requestError?.message || 'The request could not be completed'
    }
    finally {
      pending.value = false
    }
  }

  return { pending, feedback, failed, perform }
}
