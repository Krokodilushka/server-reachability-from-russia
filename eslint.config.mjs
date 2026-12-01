// @ts-check
import betterTailwindcss from 'eslint-plugin-better-tailwindcss'
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt({
  ignores: ['drizzle/**', '.data/**', '.output/**'],
}, {
  files: ['**/*.ts', '**/*.vue'],
  languageOptions: {
    parserOptions: {
      projectService: { allowDefaultProject: ['drizzle.config.ts'] },
      tsconfigRootDir: import.meta.dirname,
      extraFileExtensions: ['.vue'],
    },
  },
  rules: { '@typescript-eslint/no-floating-promises': ['error', { ignoreVoid: false }] },
}, {
  files: ['app/**/*.vue'],
  plugins: { 'better-tailwindcss': betterTailwindcss },
  settings: { 'better-tailwindcss': { entryPoint: 'app/assets/css/main.css' } },
  rules: { 'better-tailwindcss/enforce-canonical-classes': 'error' },
})
