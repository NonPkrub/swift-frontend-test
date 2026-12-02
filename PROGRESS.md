# Frontend progress

The log for this half. It ships with the frontend repo. Read it at the start of a session and update it before stopping: rewrite **Now**, tick **Done**, and add one **Log** line, newest first.

## Now

- Ticket 02 done: flag metadata, typed variations, default rule and the live Monaco preview. Next: ticket 03, targeting rules with flat conditions (the sample then matches `expected.json` exactly).
- Run commands as `corepack pnpm@10.20.0 <script>` (see Workarounds). Lint: `corepack pnpm@10.20.0 lint` (eslint is a direct devDependency now).
- Tickets: `.scratch/feature-flag-editor/issues/` in the workspace (01-07). Spec: `.scratch/feature-flag-editor/spec.md`.

## Done

- [x] Install + recursive-group spike
- [x] Flag basics + live JSON preview (the exact `expected.json` match needs the rule, ticket 03)
- [ ] Targeting rules, flat conditions
- [ ] Recursive groups
- [ ] Error summary, a11y, polish
- [ ] README, NOTES, clean build
- [ ] Bonus: drag-and-drop for rules (only if Friday has time)

## Decided

- Match `expected.json` over real GoFeatureFlag: a number `percentage`, single quotes (ADR 0002, `docs/adr/0002-match-expected-json-over-real-gofeatureflag.md`).
- A Group is a recursive AND/OR bracket of conditions. Role is a suggested attribute name.
- Native `<select>`/checkbox styled with Tailwind; no `shadcn add`, no new packages.
- Each rule, group and condition gets `crypto.randomUUID()` as its React key (`logic/factories.ts`).
- **Recursive schema** (`schema/group.ts`): Zod 4 getter, not `z.lazy`. The getter needs an explicit return type (`z.ZodArray<z.ZodDiscriminatedUnion<[...]>>`) or tsc fails with TS7023. Members are `z.discriminatedUnion('kind', [condition, group])`, so an issue inside a member keeps its exact nested path.
- **Recursive form pattern** (`components/rule-group.tsx`): a plain component `RuleGroup({ form, name, onRemove })` that renders `form.Field name={`${name}.members`} mode="array"` and recurses with `name={`${name}.members[${i}]`}`. `form` is typed `AnyForm = Pick<ReactFormExtendedApi<any x12>, 'Field'>`, so any typed parent form can be passed in.
  - Why not the composition helpers: TanStack's `DeepKeys<values>` has no depth limit, so **any typed form whose values contain `Group` fails TS2589 on every `form.Field`, even `name="key"`**. `withFieldGroup` fails twice: TS2589, and `members[i]` is `Condition | Group`, so it is never a Group-typed key. `withForm` only type-checks with the tree cut to `unknown`, a template-literal `name` type tied to the parent's shape, and casts (`pushValue` takes `never` below the cut).
  - **Rule for every parent form**: hold each group tree as `unknown` in the form's value type (`group: tree as unknown` in `defaultValues`) and keep the full Zod schema as the form-level validator. Typed `form.Field name="key"` and `form.getFieldMeta('group.members[1].members[1].members')` then type-check (probe + test). `withForm` should stay usable for the flat sections: in the probe, a `withForm` bound to the cut options type-checked except the `${string}` path (unverified for real flat sections until ticket 02).
  - Proven: `field.removeValue(i)` exists and works. A form-level `onChange` Zod validator puts an empty third-level group's error on `group.members[1].members[1].members`, and it renders inside that group only (`rule-group.test.tsx`).
- **Flag form** (`components/use-flag-form.ts`): one `useForm` with `defaultValues = sampleFlag()` (held in `useState` so the random ids stay put) and `validators: { onChange: flagSchema }`. Child components take the typed form as `FlagForm = ReturnType<typeof useFlagForm>`. Plain props, no `withForm`.
- **Value typing**: the form keeps every variation value as text plus the flag `type`. `valueFitsType` (`schema/flag.ts`) is the one check the schema refinement and the type select both use: boolean = `'true'`/`'false'`, number = non-blank and `Number.isFinite`, string = anything. `toOutput` converts to a real boolean/number/string. Changing the type clears values that no longer fit (with `setFieldValue`, which marks them touched, so their error shows).
- **When an error shows**: under a field once it is touched (`FieldError`). The variation-reference selects (default rule, later each rule) show theirs untouched too, because that error comes from editing another field (renaming or removing a variation). Their first option is an enabled "Choose a variation", so a stale value displays that option instead of React's fallback to the first real variation.
- **Preview**: `form.Subscribe selector={(state) => state.values}` → `JSON.stringify(toOutput(values), null, 2)` → `<Editor readOnly language="json">`. Import the **named** `Editor`: the package has no `exports` map, so SSR loads its CJS build and the default import arrives as the module object ("Element type is invalid ... got: object").

## Workarounds

- `pnpm` is not on PATH. Plain `corepack pnpm` resolves pnpm 12.25.1, which corepack 0.34 cannot start: it looks for `bin/pnpm.cjs` and pnpm 12 ships `.mjs`. Use `corepack pnpm@10.20.0 <cmd>` (lockfile v9; `install --frozen-lockfile` is clean).
- `pnpm dev` hung silently with no output. Cause: `@tanstack/devtools-vite` starts its event bus on port 4206, which falls in a Windows reserved range on this machine (`netsh interface ipv4 show excludedportrange protocol=tcp` lists 4153-4252). `listen` fails with `EACCES`, and `@tanstack/devtools-event-bus` 0.4.1 only retries on `EADDRINUSE`, so its start promise never settles. Fix in `vite.config.ts`: `devtools({ eventBusConfig: { port: 0 } })`, which lets the OS pick the port. After the fix `/code-challenge/feature-flag-form` returns 200.
- **Vitest runs without the TanStack Start plugin** (`vite.config.ts`: `...(process.env.VITEST ? [] : [tanstackStart()])`). Start sets `environments.client.optimizeDeps.include = [react, ...]`, which Vitest's optimizer reset does not touch, so a component's own `import { useState } from 'react'` got a pre-bundled React copy while `react-dom` (required natively by Testing Library) used the real one: every hook threw "Cannot read properties of null (reading 'useState')". Found with `DEBUG=vite-node:*` (react served from `.vite/vitest/.../deps/react.js`).
- Testing Library's auto-cleanup needs Vitest globals, which are off. A test file with more than one render needs `afterEach(cleanup)`.
- The working tree was checked out as CRLF before `.gitattributes` (`eol=lf`) landed. `prettier --check` then flags 38 files. With `--end-of-line auto` it flags 14 (starter shadcn/ui files, md, json). That is base state, not touched.

## Open

- [x] 1. `eslint@10.2.0` added as a direct devDependency (12-01, user approved; same version the lockfile already held). `pnpm lint` and `pnpm check` now find it.
- [ ] 2. `pnpm format` fails on 14 starter files. Either run `pnpm check` once (a style-only commit) or leave them. Decide before ticket 07's clean build.

## Log
- 12-01 night: ticket 02. `schema/flag.ts` (key pattern, >= 2 variations, unique names, value fits type, default must exist; every issue at its field's path), `logic/to-output.ts`, flag editor + live preview. 13 tests (6 schema, 4 output, 2 jsdom, FE 01's 1); mutations to `disable`, the default-variation check and the untouched reference error each fail a test. Fixed two harness traps (Vitest React copy, Monaco default import under SSR; see Workarounds/Decided). Dev page 200 with the form in the SSR HTML.
- 12-01 night: eslint 10.2.0 added as a devDependency (user approved); `corepack pnpm@10.20.0 lint` works.
- 12-01 night: NOTES.md started with Production notes (Monaco CDN, `pnpm audit` 180 advisories grouped by origin, TanStack Start XSS + Zod advisories, no unsafe HTML, build 692 KB, devtools stripped). Researched; nothing upgraded.

- 2026-12-01: ticket 01. Installed with corepack pnpm@10.20.0. Format hook proven on `src/lib/utils.ts`, and the Stop hook blocked on a planted TS2322 and cleared after the fix. Fixed two base errors (an unused `GalleryVerticalEnd` import failing tsc, an inline type import failing eslint) and the `pnpm dev` hang (devtools event-bus port, see Workarounds). Recursive Group spike: three levels, add/remove, nested error path, 1 jsdom test (verified it fails without `.min(1)` and with a wrong path). Chose a plain `form` + `name` component over `withForm`/`withFieldGroup` because of TS2589.
