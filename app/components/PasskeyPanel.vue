<script setup lang="ts">
import type { SavedPasskeyType } from '../../shared/auth.ts'

const { data, error, refresh } = await useFetch('/api/auth/passkeys')
const name = ref('')
const { authenticate } = usePasskeys()
const { pending, feedback, failed, perform } = useOperation()

async function add() {
  await perform(async () => {
    await authenticate('add', name.value.trim())
    name.value = ''
    await refresh()
  }, 'Passkey added.')
}

async function remove(key: SavedPasskeyType) {
  if (!window.confirm('Remove passkey ' + key.name + '?')) {
    return
  }
  await perform(async () => {
    await $fetch('/api/auth/passkeys/' + encodeURIComponent(key.id), { method: 'DELETE' })
    await refresh()
  }, 'Passkey removed.')
}
</script>

<template>
  <section class="space-y-4">
    <h1 class="text-2xl font-semibold tracking-tight">
      Passkeys
    </h1>
    <OperationMessage
      :message="error?.message || feedback"
      :failed="Boolean(error) || failed"
    />
    <UCard>
      <form
        class="flex max-w-xl flex-wrap items-end gap-3"
        @submit.prevent="add"
      >
        <label class="field-label grow">New passkey name
          <input
            v-model="name"
            class="field-input"
            placeholder="Backup key"
            maxlength="60"
            required
          >
        </label>
        <UButton
          type="submit"
          icon="i-lucide-key-round"
          :loading="pending"
        >
          Add passkey
        </UButton>
      </form>
    </UCard>
    <UCard v-if="data?.length">
      <div class="divide-y divide-default">
        <div
          v-for="key in data"
          :key="key.id"
          class="flex flex-wrap items-center justify-between gap-2 py-3"
        >
          <div>
            <p class="text-sm font-medium">
              {{ key.name }}
            </p>
            <p class="text-xs text-muted">
              Added {{ displayTime(key.createdAt) }}
            </p>
          </div>
          <UButton
            v-if="data.length > 1"
            size="sm"
            color="error"
            variant="ghost"
            :disabled="pending"
            @click="remove(key)"
          >
            Remove
          </UButton>
        </div>
      </div>
    </UCard>
  </section>
</template>
