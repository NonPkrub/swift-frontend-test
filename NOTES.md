# Frontend notes

Decisions a reviewer should know. Each one says what was chosen and why. (The structure, recursive-group and output-format sections arrive with the later tickets.)

## Production notes

This is a local exam build. These are the known gaps and what production would change. Nothing here was changed in code, and no dependency was upgraded, so the starter's lockfile still installs exactly as given.

### The JSON preview loads its editor from a CDN
- `@monaco-editor/react` uses `@monaco-editor/loader` 1.7.0, whose default config fetches Monaco at runtime from `cdn.jsdelivr.net/npm/monaco-editor@0.55.1/min/vs` (read in the installed package). `monaco-editor` itself is not in `node_modules`.
- So the preview needs internet access, and a strict Content-Security-Policy would have to allow jsDelivr.
- Production: add `monaco-editor` and pass it to `loader.config({ monaco })` so it is bundled and served from our own origin.

### `pnpm audit` reports 180 advisories: almost all are tooling
Grouped by the direct dependency they come through (rows add up to 181 because one advisory arrives through two dependencies):

| Via | Advisories | Ships to the browser? |
|---|---:|---|
| `shadcn` (the CLI that copies UI components) | 68 | No. The starter lists it under `dependencies`, so `pnpm audit --prod` still counts it. |
| `jsdom`, `vitest` (tests) | 36 | No |
| `vite`, `@tanstack/devtools-vite`, `@tanstack/eslint-config` (build and lint) | 37 | No |
| `@monaco-editor/react` | 21 | Mostly its tooling dependencies (e.g. `js-yaml`) |
| `@tanstack/react-start`, `@tanstack/react-devtools` | 17 | The devtools are stripped from the production build (searched `dist/client`, no devtools code found) |
| `zod`, `@tailwindcss/typography` | 2 | Zod, see below |

Two advisories touch code that runs:
- **TanStack Start 1.167.16: [unauthenticated reflected XSS in the Start server](https://github.com/advisories/GHSA-qx66-fv34-fjm8)** (critical, fixed in 1.168.60). It is in the server, which only runs locally here. The starter's `package.json` says `"latest"`, but the lockfile pins 1.167.16. Production: update the lockfile to a patched release and rerun the tests and build.
- **Zod 4.3.6: [memory exhaustion validating oversized constrained collections](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)** (high, fixed in 4.6.6). Our Zod schema only validates the user's own form in their own browser, so the worst case is a user slowing their own tab. Production: upgrade when a server ever validates untrusted input with Zod.

### No unsafe HTML in the code
- Searched `src/` for `dangerouslySetInnerHTML`, `innerHTML`, `eval(` and `new Function(`. The only hit is the starter's theme script in `src/routes/__root.tsx`, a fixed string with no user input.
- React escapes everything else it renders, and the preview shows JSON in a read-only editor, not as HTML.

### Development only
- The dev-tools event bus listens on an OS-picked port (`eventBusConfig: { port: 0 }` in `vite.config.ts`). Its default port 4206 sits in a range Windows reserves on some machines; the listen then fails and `vite dev` hangs with no output.
- Production build: `pnpm build` succeeds; the client bundle is 692 KB before Monaco's CDN load.
