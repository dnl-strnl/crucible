import { defineConfig } from 'vite'

// Builds teaser.html alone, to be served from /crucible/ as a GitHub Pages project site.
export default defineConfig({
  base: '/crucible/',
  build: { rolldownOptions: { input: 'teaser.html' } },
})
