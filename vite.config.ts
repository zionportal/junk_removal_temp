import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const page = (relativePath: string): string => fileURLToPath(new URL(relativePath, import.meta.url))

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        home: page('index.html'),
        contact: page('contact.html'),
        areas: page('areas-we-serve.html'),
        thanks: page('thank-you.html'),
        residential: page('services/residential-junk-removal.html'),
        commercial: page('services/commercial-junk-removal.html'),
        furniture: page('services/furniture-appliance-removal.html'),
        cleanouts: page('services/property-cleanouts.html'),
      },
    },
  },
})
