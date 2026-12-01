<script setup lang="ts">
import type { CheckRunType } from '../../shared/monitoring.ts'

const props = defineProps<{ projectId: number }>()
const request = useRequestFetch()
const historyUrl = '/api/projects/' + props.projectId + '/history'
const { data, error, refresh } = await useAsyncData('history-' + props.projectId, () => request<CheckRunType[]>(historyUrl))
const older = ref<CheckRunType[]>([])
const reachedEnd = ref(false)
const selectedId = ref<number>()
const runs = computed(() => [...(data.value ?? []), ...older.value])
const selected = computed(() => runs.value.find(run => run.id === selectedId.value) ?? runs.value[0])
const selection = computed({
  get: () => selected.value?.id,
  set: (value: number | undefined) => { selectedId.value = value },
})
const { pending, feedback, failed, perform } = useOperation()

async function loadOlder() {
  await perform(async () => {
    const before = runs.value.at(-1)?.id
    if (before) {
      const rows = await $fetch<CheckRunType[]>(historyUrl, { query: { before } })
      older.value.push(...rows)
      reachedEnd.value = rows.length < 25
    }
  })
}

async function reload() {
  older.value = []
  reachedEnd.value = false
  selectedId.value = undefined
  await refresh()
}
</script>

<template>
  <UCard>
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="font-semibold">
          Check history
        </h3>
        <UButton
          size="sm"
          color="neutral"
          variant="ghost"
          icon="i-lucide-refresh-cw"
          @click="reload"
        >
          Refresh
        </UButton>
      </div>
      <OperationMessage
        :message="error?.message || feedback"
        :failed="Boolean(error) || failed"
      />
      <p
        v-if="!selected && !error"
        class="text-sm text-muted"
      >
        No completed checks yet.
      </p>
      <template v-if="selected">
        <div class="flex flex-wrap items-end gap-3">
          <label class="field-label">Check
            <select
              v-model.number="selection"
              class="field-input"
            >
              <option
                v-for="run in runs"
                :key="run.id"
                :value="run.id"
              >{{ displayTime(run.startedAt) }}</option>
            </select>
          </label>
          <UButton
            v-if="runs.length >= 25 && !reachedEnd"
            color="neutral"
            variant="outline"
            :loading="pending"
            @click="loadOlder"
          >
            Load older
          </UButton>
        </div>
        <p class="break-all font-mono text-xs text-muted">
          {{ selected.targetUrl }}
        </p>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="text-xs text-muted">
              <tr class="border-b border-default">
                <th
                  scope="col"
                  class="py-2 pr-3"
                >
                  Location
                </th>
                <th
                  scope="col"
                  class="py-2 pr-3"
                >
                  Result
                </th>
                <th
                  scope="col"
                  class="py-2 pr-3"
                >
                  Received
                </th>
                <th
                  scope="col"
                  class="py-2"
                >
                  Duration
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-default">
              <tr
                v-for="result in selected.results"
                :key="result.locationId"
              >
                <td class="py-2 pr-3">
                  {{ result.locationName }} <span class="text-xs text-muted">{{ result.country }}</span>
                </td>
                <td
                  class="py-2 pr-3"
                  :class="result.success ? 'text-success' : 'text-error'"
                >
                  {{ result.error || 'Complete' }}
                </td>
                <td class="py-2 pr-3 tabular-nums">
                  {{ result.receivedBytes.toLocaleString('en-GB') }} B
                </td>
                <td class="py-2 tabular-nums">
                  {{ result.durationMs }} ms
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>
  </UCard>
</template>
