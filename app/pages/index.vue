<script setup lang="ts">
import type { DashboardType } from '../../shared/monitoring.ts'

const navigation = [
  { value: 'projects', label: 'Projects', icon: 'i-lucide-server' },
  { value: 'locations', label: 'Probe locations', icon: 'i-lucide-globe' },
  { value: 'telegram', label: 'Telegram', icon: 'i-lucide-send' },
  { value: 'geonode', label: 'Geonode', icon: 'i-lucide-route' },
  { value: 'passkeys', label: 'Passkeys', icon: 'i-lucide-key-round' },
] as const
type SectionType = typeof navigation[number]['value']

const request = useRequestFetch()
const { data: auth, error: authError, refresh: refreshAuth } = await useFetch('/api/auth/status')
const { data: dashboard, error: dashboardError, refresh } = await useAsyncData('reach-dashboard', async () => {
  return { value: auth.value?.authenticated ? await request<DashboardType>('/api/dashboard') : null }
})
const data = computed(() => dashboard.value?.value ?? null)
const visibleNavigation = computed(() => navigation.filter(item => !auth.value?.developmentAccess || item.value !== 'passkeys'))
const section = ref<SectionType>('projects')
const { authenticate } = usePasskeys()
const { pending, feedback, failed, perform } = useOperation()
let timer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  timer = setInterval(() => {
    if (auth.value?.authenticated && section.value === 'projects') {
      refresh().catch(() => undefined)
    }
  }, 15_000)
})
onUnmounted(() => clearInterval(timer))

async function signIn() {
  await perform(async () => {
    await authenticate(auth.value?.initialized ? 'login' : 'setup')
    await refreshAuth()
    section.value = 'projects'
    await refresh()
  })
}

async function signOut() {
  await perform(async () => {
    await $fetch('/api/auth/logout', { method: 'POST' })
    await refreshAuth()
    await refresh()
  })
}
</script>

<template>
  <main
    v-if="!auth?.authenticated"
    class="grid min-h-screen place-items-center bg-elevated p-5"
  >
    <UCard class="w-full max-w-md">
      <div class="space-y-5">
        <div class="grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
          <UIcon
            name="i-lucide-activity"
            class="size-6"
          />
        </div>
        <div>
          <h1 class="text-2xl font-semibold tracking-tight">
            Server Reachability
          </h1>
          <p class="mt-2 text-sm text-muted">
            {{ auth?.initialized ? 'Use a registered passkey to open the dashboard.' : 'Register the first administrator passkey to set up this dashboard.' }}
          </p>
        </div>
        <OperationMessage
          :message="authError?.message || feedback"
          :failed="Boolean(authError) || failed"
        />
        <UButton
          block
          size="lg"
          icon="i-lucide-key-round"
          :loading="pending"
          :disabled="!auth"
          @click="signIn"
        >
          {{ auth?.initialized ? 'Sign in with a passkey' : 'Register a passkey' }}
        </UButton>
      </div>
    </UCard>
  </main>

  <div
    v-else
    class="min-h-screen bg-elevated/50"
  >
    <header class="border-b border-default bg-default">
      <div class="mx-auto flex max-w-360 items-center justify-between gap-4 p-4  sm:px-7">
        <div class="flex items-center gap-3">
          <div class="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
            <UIcon
              name="i-lucide-activity"
              class="size-5"
            />
          </div>
          <span class="font-semibold tracking-tight">Server Reachability</span>
        </div>
        <UButton
          v-if="!auth.developmentAccess"
          color="neutral"
          variant="ghost"
          icon="i-lucide-log-out"
          :loading="pending"
          @click="signOut"
        >
          Sign out
        </UButton>
      </div>
    </header>
    <div class="mx-auto grid max-w-360 gap-5 px-4 py-5 sm:px-7 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8 lg:py-8">
      <nav
        aria-label="Dashboard"
        class="flex flex-wrap gap-1 self-start lg:flex-col"
      >
        <UButton
          v-for="item in visibleNavigation"
          :key="item.value"
          :color="section === item.value ? 'primary' : 'neutral'"
          :variant="section === item.value ? 'soft' : 'ghost'"
          :icon="item.icon"
          :aria-current="section === item.value ? 'page' : undefined"
          class="justify-start"
          @click="section = item.value"
        >
          {{ item.label }}
        </UButton>
      </nav>
      <main class="min-w-0 space-y-4">
        <OperationMessage
          :message="dashboardError?.message || feedback"
          :failed="Boolean(dashboardError) || failed"
        />
        <template v-if="data">
          <ProjectPanel
            v-if="section === 'projects'"
            :dashboard="data"
            @updated="refresh()"
          />
          <PasskeyPanel v-else-if="section === 'passkeys'" />
          <SettingsPanel
            v-else
            :key="section"
            :section="section"
            :dashboard="data"
            @updated="refresh()"
          />
        </template>
      </main>
    </div>
  </div>
</template>
