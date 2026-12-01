import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import tsconfigPaths from 'vite-tsconfig-paths'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const config = defineConfig({
  plugins: [
    // Port 0 = OS-assigned. The default 4206 sits in a Windows reserved range (Hyper-V/WSL)
    // on some machines; listen fails with EACCES, which the event bus never handles, so
    // `vite dev` hangs silently before printing anything.
    devtools({ eventBusConfig: { port: 0 } }),
    tsconfigPaths({ projects: ['./tsconfig.json'] }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ],
})

export default config
