import { defineConfig } from 'vite'

// Le site est une page unique. Les anciennes pages et démos restent hors de la publication.
export default defineConfig({
  build: { rollupOptions: { input: 'index.html' } }
})
