<script setup lang="ts">
import type { DashboardType, ProbeLocationType, TelegramRecipientType } from '../../shared/monitoring.ts'

const props = defineProps<{ section: 'locations' | 'telegram' | 'geonode', dashboard: DashboardType }>()
const emit = defineEmits<{ updated: [] }>()
const { pending, feedback, failed, perform } = useOperation()
const locationForm = reactive({ id: 0, name: '', country: 'RU', asn: '' })
const recipientForm = reactive({ id: 0, name: '', chatId: '', threadId: '' })
const geonodeUser = ref(props.dashboard.settings.geonodeUser)
const geonodePassword = ref('')
const telegramToken = ref('')

function editLocation(location?: ProbeLocationType) {
  Object.assign(locationForm, location
    ? { id: location.id, name: location.name, country: location.country, asn: location.asn?.toString() ?? '' }
    : { id: 0, name: '', country: 'RU', asn: '' })
}

function editRecipient(recipient?: TelegramRecipientType) {
  Object.assign(recipientForm, recipient
    ? { id: recipient.id, name: recipient.name, chatId: recipient.chatId, threadId: recipient.threadId?.toString() ?? '' }
    : { id: 0, name: '', chatId: '', threadId: '' })
}

async function saveLocation() {
  await perform(async () => {
    const body = { name: locationForm.name, country: locationForm.country, asn: locationForm.asn ? Number(locationForm.asn) : null }
    if (locationForm.id) {
      await $fetch('/api/locations/' + locationForm.id, { method: 'PUT', body })
    }
    else {
      await $fetch('/api/locations', { method: 'POST', body })
    }
    editLocation()
    emit('updated')
  }, 'Probe location saved.')
}

async function saveRecipient() {
  await perform(async () => {
    const body = { name: recipientForm.name, chatId: recipientForm.chatId, threadId: recipientForm.threadId ? Number(recipientForm.threadId) : null }
    if (recipientForm.id) {
      await $fetch('/api/recipients/' + recipientForm.id, { method: 'PUT', body })
    }
    else {
      await $fetch('/api/recipients', { method: 'POST', body })
    }
    editRecipient()
    emit('updated')
  }, 'Telegram recipient saved.')
}

async function remove(kind: 'locations' | 'recipients', id: number, name: string) {
  if (!window.confirm('Delete ' + name + '?')) {
    return
  }
  await perform(async () => {
    await $fetch('/api/' + kind + '/' + id, { method: 'DELETE' })
    if (kind === 'locations' && locationForm.id === id) {
      editLocation()
    }
    if (kind === 'recipients' && recipientForm.id === id) {
      editRecipient()
    }
    emit('updated')
  }, 'Deleted.')
}

async function saveGeonode() {
  await perform(async () => {
    await $fetch('/api/settings', {
      method: 'PUT',
      body: { geonodeUser: geonodeUser.value, geonodePassword: geonodePassword.value || undefined },
    })
    geonodePassword.value = ''
    emit('updated')
  }, 'Geonode credentials saved.')
}

async function saveTelegram() {
  await perform(async () => {
    await $fetch('/api/settings', { method: 'PUT', body: { telegramToken: telegramToken.value } })
    telegramToken.value = ''
    emit('updated')
  }, 'Telegram bot token saved.')
}

async function testTelegram(id: number) {
  await perform(async () => {
    await $fetch('/api/recipients/' + id + '/test', { method: 'POST' })
  }, 'Test message sent.')
}
</script>

<template>
  <section class="space-y-4">
    <h1 class="text-2xl font-semibold tracking-tight">
      {{ section === 'locations' ? 'Probe locations' : section === 'geonode' ? 'Geonode' : 'Telegram' }}
    </h1>
    <OperationMessage
      :message="feedback"
      :failed="failed"
    />

    <template v-if="section === 'locations'">
      <UCard>
        <h2 class="mb-4 font-semibold">
          {{ locationForm.id ? 'Edit location' : 'Add location' }}
        </h2>
        <form
          class="space-y-4"
          @submit.prevent="saveLocation"
        >
          <div class="grid gap-3 sm:grid-cols-3">
            <label class="field-label">Name
              <input
                v-model="locationForm.name"
                class="field-input"
                required
                placeholder="MTS"
              >
            </label>
            <label class="field-label">Country
              <input
                v-model="locationForm.country"
                class="field-input uppercase"
                required
                maxlength="2"
                placeholder="RU"
              >
            </label>
            <label class="field-label">Provider ASN
              <input
                v-model="locationForm.asn"
                class="field-input"
                type="number"
                min="1"
                :required="locationForm.country.toUpperCase() === 'RU'"
              >
            </label>
          </div>
          <p class="text-sm text-muted">
            Russian checks require a provider ASN. Locations outside Russia are controls.
          </p>
          <div class="flex gap-2">
            <UButton
              type="submit"
              :loading="pending"
            >
              Save location
            </UButton>
            <UButton
              v-if="locationForm.id"
              type="button"
              color="neutral"
              variant="ghost"
              @click="editLocation()"
            >
              Cancel
            </UButton>
          </div>
        </form>
      </UCard>
      <UCard v-if="dashboard.locations.length">
        <div class="divide-y divide-default">
          <div
            v-for="location in dashboard.locations"
            :key="location.id"
            class="flex flex-wrap items-center justify-between gap-2 py-2"
          >
            <div class="flex items-center gap-2 text-sm">
              <span class="font-medium">{{ location.name }}</span>
              <span class="text-muted">{{ location.country }}{{ location.asn ? ' · AS' + location.asn : '' }}</span>
            </div>
            <div class="flex gap-1">
              <UButton
                size="sm"
                color="neutral"
                variant="ghost"
                @click="editLocation(location)"
              >
                Edit
              </UButton>
              <UButton
                size="sm"
                color="error"
                variant="ghost"
                @click="remove('locations', location.id, location.name)"
              >
                Delete
              </UButton>
            </div>
          </div>
        </div>
      </UCard>
    </template>

    <UCard v-else-if="section === 'geonode'">
      <form
        class="max-w-xl space-y-4"
        @submit.prevent="saveGeonode"
      >
        <p class="text-sm text-muted">
          Use the base API username. Country and ASN targeting are added to each probe.
        </p>
        <label class="field-label">API username
          <input
            v-model="geonodeUser"
            class="field-input"
            autocomplete="off"
          >
        </label>
        <label class="field-label">API password
          <input
            v-model="geonodePassword"
            class="field-input"
            type="password"
            autocomplete="new-password"
            :placeholder="dashboard.settings.hasGeonodePassword ? 'Password is saved' : undefined"
          >
        </label>
        <UButton
          type="submit"
          :loading="pending"
        >
          Save credentials
        </UButton>
      </form>
    </UCard>

    <template v-else>
      <UCard>
        <form
          class="max-w-xl space-y-4"
          @submit.prevent="saveTelegram"
        >
          <label class="field-label">Bot token
            <input
              v-model="telegramToken"
              class="field-input"
              type="password"
              autocomplete="new-password"
              :placeholder="dashboard.settings.hasTelegramToken ? 'Token is saved' : undefined"
              required
            >
          </label>
          <UButton
            type="submit"
            :loading="pending"
          >
            Save bot token
          </UButton>
        </form>
      </UCard>
      <UCard>
        <h2 class="mb-4 font-semibold">
          {{ recipientForm.id ? 'Edit recipient' : 'Add recipient' }}
        </h2>
        <form
          class="space-y-4"
          @submit.prevent="saveRecipient"
        >
          <div class="grid gap-3 sm:grid-cols-3">
            <label class="field-label">Name
              <input
                v-model="recipientForm.name"
                class="field-input"
                required
                placeholder="Infrastructure"
              >
            </label>
            <label class="field-label">Chat ID
              <input
                v-model="recipientForm.chatId"
                class="field-input"
                required
                placeholder="-1001234567890"
              >
            </label>
            <label class="field-label">Topic ID (optional)
              <input
                v-model="recipientForm.threadId"
                class="field-input"
                type="number"
                min="1"
              >
            </label>
          </div>
          <div class="flex gap-2">
            <UButton
              type="submit"
              :loading="pending"
            >
              Save recipient
            </UButton>
            <UButton
              v-if="recipientForm.id"
              type="button"
              color="neutral"
              variant="ghost"
              @click="editRecipient()"
            >
              Cancel
            </UButton>
          </div>
        </form>
      </UCard>
      <UCard v-if="dashboard.recipients.length">
        <div class="divide-y divide-default">
          <div
            v-for="recipient in dashboard.recipients"
            :key="recipient.id"
            class="flex flex-wrap items-center justify-between gap-2 py-2"
          >
            <div class="flex items-center gap-2 text-sm">
              <span class="font-medium">{{ recipient.name }}</span>
              <span class="text-muted">{{ recipient.chatId }}{{ recipient.threadId ? ' · topic ' + recipient.threadId : '' }}</span>
            </div>
            <div class="flex gap-1">
              <UButton
                size="sm"
                color="neutral"
                variant="ghost"
                :disabled="pending || !dashboard.settings.hasTelegramToken"
                @click="testTelegram(recipient.id)"
              >
                Send test
              </UButton>
              <UButton
                size="sm"
                color="neutral"
                variant="ghost"
                @click="editRecipient(recipient)"
              >
                Edit
              </UButton>
              <UButton
                size="sm"
                color="error"
                variant="ghost"
                @click="remove('recipients', recipient.id, recipient.name)"
              >
                Delete
              </UButton>
            </div>
          </div>
        </div>
      </UCard>
    </template>
  </section>
</template>
