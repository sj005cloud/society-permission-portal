import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import viteTsConfigPaths from 'vite-tsconfig-paths'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'

const config = defineConfig({
  plugins: [
    devtools(),
    // this is the plugin that enables path aliases
    viteTsConfigPaths({
      projects: ['./tsconfig.json'],
    }),
    tailwindcss(),
    tanstackStart(),
    nitro({
      // Vercel stays the default; Render sets NITRO_PRESET=node-server
      preset: process.env.NITRO_PRESET || 'vercel',
    }),
    viteReact(),
  ],
  ssr: {
    noExternal: ['@tabler/icons-react'],
  },
  server: {
    port: 3000,
  },
})

export default config
