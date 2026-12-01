<script setup lang="ts">
defineProps<{ message: string, failed?: boolean }>()
</script>

<template>
  <UAlert
    v-if="message"
    :color="failed ? 'error' : 'success'"
    :icon="failed ? 'i-lucide-circle-alert' : 'i-lucide-circle-check'"
    :description="message"
    variant="subtle"
  />
</template>
