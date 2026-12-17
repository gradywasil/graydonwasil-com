import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Two pages: the site, and the link-in-bio page at /links (links/index.html).
    rolldownOptions: {
      input: {
        main: fileURLToPath(new URL('index.html', import.meta.url)),
        links: fileURLToPath(new URL('links/index.html', import.meta.url)),
      },
    },
    // Game art is only fetched when that game is on stage, so never inline
    // it into the bundle as base64.
    assetsInlineLimit: (file) => (file.replace(/\\/g, '/').includes('/assets/games/') ? false : undefined),
  },
})
