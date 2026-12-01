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
    // Not under Vitest: Start pre-bundles React for the browser environment, so a component's
    // `import { useState } from 'react'` got a second React copy while react-dom (loaded natively
    // by Testing Library) used the real one, and every hook threw "reading 'useState'" of null.
    ...(process.env.VITEST ? [] : [tanstackStart()]),
    viteReact(),
  ],
})

export default config
