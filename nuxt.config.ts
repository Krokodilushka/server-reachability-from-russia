export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxt/eslint'],
  devtools: { enabled: false },
  app: {
    head: {
      title: 'Server Reachability',
      meta: [{ name: 'description', content: 'Measure file downloads from Russian and international networks.' }],
    },
  },
  css: ['~/assets/css/main.css'],
  ui: { fonts: false },
  routeRules: {
    '/**': { headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/api/**': { headers: { 'Cache-Control': 'no-store' } },
  },
  nitro: { preset: 'node-server' },
  typescript: { strict: true, typeCheck: true },
  telemetry: false,
  eslint: { config: { stylistic: { indent: 2, semi: false } } },
  icon: { serverBundle: { collections: ['lucide'] } },
})
