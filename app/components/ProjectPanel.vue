<script setup lang="ts">
import type { DashboardType, ProjectType } from '../../shared/monitoring.ts'
import type { ProjectInputType } from '../../shared/validation.ts'

const props = defineProps<{ dashboard: DashboardType }>()
const emit = defineEmits<{ updated: [] }>()
const { pending, feedback, failed, perform } = useOperation()
const editing = ref(false)
const editingId = ref<number | null>(null)
const historyId = ref<number | null>(null)
const historyProject = computed(() => props.dashboard.projects.find(project => project.id === historyId.value))

const emptyDraft = (): ProjectInputType => ({
  name: '',
  url: '',
  intervalMinutes: 60,
  enabled: true,
  expectedBytes: 50_000,
  expectedSha256: '',
  locationIds: [],
  recipientIds: [],
})
const draft = reactive(emptyDraft())

function openEditor(project?: ProjectType) {
  editingId.value = project?.id ?? null
  Object.assign(draft, project
    ? {
        name: project.name,
        url: project.url,
        intervalMinutes: project.intervalMinutes,
        enabled: project.enabled,
        expectedBytes: project.expectedBytes,
        expectedSha256: project.expectedSha256,
        locationIds: [...project.locationIds],
        recipientIds: [...project.recipientIds],
      }
    : emptyDraft())
  editing.value = true
  feedback.value = ''
}

async function loadMetadata() {
  await perform(async () => {
    const url = draft.url.trim()
    const metadata = await $fetch('/api/metadata', { method: 'POST', body: { url } })
    if (draft.url.trim() === url) {
      draft.expectedSha256 = metadata.sha256
      draft.expectedBytes = metadata.sizeBytes
    }
  })
}

async function save() {
  await perform(async () => {
    if (editingId.value === null) {
      await $fetch('/api/projects', { method: 'POST', body: draft })
    }
    else {
      await $fetch('/api/projects/' + editingId.value, { method: 'PUT', body: draft })
    }
    editing.value = false
    emit('updated')
  }, 'Project saved.')
}

async function queue(project: ProjectType) {
  await perform(async () => {
    await $fetch('/api/projects/' + project.id + '/queue', { method: 'POST' })
    emit('updated')
  }, 'Queued for the next available minute.')
}

async function remove(project: ProjectType) {
  if (!window.confirm('Delete ' + project.name + ' and its check history?')) {
    return
  }
  await perform(async () => {
    await $fetch('/api/projects/' + project.id, { method: 'DELETE' })
    if (historyId.value === project.id) {
      historyId.value = null
    }
    emit('updated')
  }, 'Project deleted.')
}

function status(project: ProjectType) {
  if (!project.enabled) {
    return { label: 'Paused', color: 'neutral' } as const
  }
  const run = project.lastRun
  if (!run) {
    return { label: 'Waiting', color: 'neutral' } as const
  }
  const passed = run.russianPassed + run.foreignPassed
  if (passed === run.russianTotal + run.foreignTotal) {
    return { label: 'Reachable', color: 'success' } as const
  }
  return passed ? { label: 'Partial outage', color: 'warning' } as const : { label: 'Unavailable', color: 'error' } as const
}
</script>

<template>
  <section class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-2xl font-semibold tracking-tight">
        Projects
      </h1>
      <UButton
        icon="i-lucide-plus"
        @click="openEditor()"
      >
        Add project
      </UButton>
    </div>
    <OperationMessage
      :message="feedback"
      :failed="failed"
    />
    <UAlert
      v-if="!dashboard.settings.geonodeUser || !dashboard.settings.hasGeonodePassword"
      color="warning"
      variant="subtle"
      icon="i-lucide-route"
      title="Save Geonode credentials to start scheduled checks."
    />

    <UCard v-if="editing">
      <template #header>
        <h2 class="font-semibold">
          {{ editingId === null ? 'New project' : 'Edit project' }}
        </h2>
      </template>
      <form
        class="space-y-5"
        @submit.prevent="save"
      >
        <div class="grid gap-4 sm:grid-cols-2">
          <label class="field-label">Name
            <input
              v-model="draft.name"
              class="field-input"
              required
              maxlength="60"
              placeholder="Front server"
            >
          </label>
          <label class="field-label">Interval in minutes
            <input
              v-model.number="draft.intervalMinutes"
              class="field-input"
              type="number"
              min="1"
              max="10080"
              required
            >
          </label>
          <label class="field-label sm:col-span-2">Download URL
            <input
              v-model="draft.url"
              class="field-input"
              type="url"
              required
              placeholder="https://example.com/reach-check/file.bin"
            >
          </label>
          <label class="field-label">Expected bytes
            <input
              v-model.number="draft.expectedBytes"
              class="field-input"
              type="number"
              min="1"
              max="10000000"
              required
            >
          </label>
          <label class="flex items-center gap-2 self-end py-2 text-sm">
            <input
              v-model="draft.enabled"
              type="checkbox"
              class="accent-primary"
            > Enable scheduled checks
          </label>
          <div class="flex flex-wrap items-end gap-2 sm:col-span-2">
            <label class="field-label min-w-48 grow">Expected SHA-256
              <input
                v-model="draft.expectedSha256"
                class="field-input font-mono"
                required
                minlength="64"
                maxlength="64"
              >
            </label>
            <UButton
              type="button"
              color="neutral"
              variant="outline"
              :loading="pending"
              :disabled="!draft.url"
              @click="loadMetadata"
            >
              Get SHA-256
            </UButton>
          </div>
        </div>
        <fieldset>
          <legend class="mb-2 text-sm font-medium">
            Probe locations
          </legend>
          <p
            v-if="!dashboard.locations.length"
            class="text-sm text-muted"
          >
            Create locations in Probe locations.
          </p>
          <div class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            <label
              v-for="location in dashboard.locations"
              :key="location.id"
              class="flex items-center gap-2 text-sm"
            >
              <input
                v-model="draft.locationIds"
                type="checkbox"
                class="accent-primary"
                :value="location.id"
              >
              {{ location.name }} <span class="text-muted">{{ location.country }}</span>
            </label>
          </div>
        </fieldset>
        <fieldset>
          <legend class="mb-2 text-sm font-medium">
            Telegram recipients
          </legend>
          <p
            v-if="!dashboard.recipients.length"
            class="text-sm text-muted"
          >
            Create recipients in Telegram.
          </p>
          <div class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            <label
              v-for="recipient in dashboard.recipients"
              :key="recipient.id"
              class="flex items-center gap-2 text-sm"
            >
              <input
                v-model="draft.recipientIds"
                type="checkbox"
                class="accent-primary"
                :value="recipient.id"
              >
              {{ recipient.name }}
            </label>
          </div>
        </fieldset>
        <div class="flex gap-2">
          <UButton
            type="submit"
            :loading="pending"
            :disabled="!draft.locationIds.length"
          >
            Save project
          </UButton>
          <UButton
            type="button"
            color="neutral"
            variant="ghost"
            @click="editing = false"
          >
            Cancel
          </UButton>
        </div>
      </form>
    </UCard>

    <UCard v-if="!dashboard.projects.length && !editing">
      <p class="text-sm text-muted">
        Add a project to check a file from your selected networks.
      </p>
    </UCard>

    <div
      v-for="project in dashboard.projects"
      :key="project.id"
      class="space-y-3"
    >
      <UCard>
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="font-semibold">
                {{ project.name }}
              </h2>
              <UBadge
                :color="status(project).color"
                variant="subtle"
              >
                {{ status(project).label }}
              </UBadge>
            </div>
            <p class="mt-1 break-all font-mono text-xs text-muted">
              {{ project.url }}
            </p>
          </div>
          <div class="flex flex-wrap gap-1">
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              :disabled="!project.enabled || pending"
              @click="queue(project)"
            >
              Check now
            </UButton>
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              @click="openEditor(project)"
            >
              Edit
            </UButton>
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              @click="historyId = historyId === project.id ? null : project.id"
            >
              History
            </UButton>
            <UButton
              color="error"
              variant="ghost"
              size="sm"
              icon="i-lucide-trash-2"
              aria-label="Delete project"
              @click="remove(project)"
            />
          </div>
        </div>
        <dl class="mt-4 flex flex-wrap gap-x-8 gap-y-3 border-t border-default pt-4 text-sm">
          <div>
            <dt class="text-xs text-muted">
              Russia
            </dt>
            <dd class="font-semibold tabular-nums">
              {{ project.lastRun ? project.lastRun.russianPassed + '/' + project.lastRun.russianTotal : '—' }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-muted">
              International
            </dt>
            <dd class="font-semibold tabular-nums">
              {{ project.lastRun ? project.lastRun.foreignPassed + '/' + project.lastRun.foreignTotal : '—' }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-muted">
              Last check
            </dt>
            <dd>{{ project.lastRun ? displayTime(project.lastRun.startedAt) : '—' }}</dd>
          </div>
          <div v-if="project.enabled">
            <dt class="text-xs text-muted">
              Next due
            </dt>
            <dd>{{ displayTime(project.nextRunAt) }} <span class="text-xs text-muted">· {{ project.intervalMinutes }} min</span></dd>
          </div>
        </dl>
      </UCard>
      <CheckHistory
        v-if="historyProject?.id === project.id"
        :key="project.id"
        :project-id="project.id"
      />
    </div>
  </section>
</template>
