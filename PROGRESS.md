# Frontend progress

The log for this half. It ships with the frontend repo. Read it at the start of a session and update it before stopping: rewrite **Now**, tick **Done**, and add one **Log** line, newest first.

## Now

- Ticket 01 done: packages installed, both hooks proven, recursive Group pattern settled (see Decided). Next: ticket 02, flag basics + live JSON preview.
- Run commands as `corepack pnpm@10.20.0 <script>` (see Workarounds). Lint needs the eslint path until Open item 1 is settled.
- Tickets: `.scratch/feature-flag-editor/issues/` in the workspace (01-07). Spec: `.scratch/feature-flag-editor/spec.md`.

## Done

- [x] Install + recursive-group spike
- [ ] Flag basics + live JSON preview (sample = `expected.json` exactly)
- [ ] Targeting rules, flat conditions
- [ ] Recursive groups
- [ ] Error summary, a11y, polish
- [ ] README, NOTES, clean build
- [ ] Bonus: drag-and-drop for rules (only if Friday has time)

## Decided

- Match `expected.json` over real GoFeatureFlag: a number `percentage`, single quotes (ADR 0002).
- A Group is a recursive AND/OR bracket of conditions. Role is a suggested attribute name.
- Native `<select>`/checkbox styled with Tailwind; no `shadcn add`, no new packages.
- Each rule, group and condition gets `crypto.randomUUID()` as its React key (`logic/factories.ts`).
- **Recursive schema** (`schema/group.ts`): Zod 4 getter, not `z.lazy`. The getter needs an explicit return type (`z.ZodArray<z.ZodDiscriminatedUnion<[...]>>`) or tsc fails with TS7023. Members are `z.discriminatedUnion('kind', [condition, group])`, so an issue inside a member keeps its exact nested path.
- **Recursive form pattern** (`components/rule-group.tsx`): a plain component `RuleGroup({ form, name, onRemove })` that renders `form.Field name={`${name}.members`} mode="array"` and recurses with `name={`${name}.members[${i}]`}`. `form` is typed `AnyForm = Pick<ReactFormExtendedApi<any x12>, 'Field'>`, so any typed parent form can be passed in.
  - Why not the composition helpers: TanStack's `DeepKeys<values>` has no depth limit, so **any typed form whose values contain `Group` fails TS2589 on every `form.Field`, even `name="key"`**. `withFieldGroup` fails twice: TS2589, and `members[i]` is `Condition | Group`, so it is never a Group-typed key. `withForm` only type-checks with the tree cut to `unknown`, a template-literal `name` type tied to the parent's shape, and casts (`pushValue` takes `never` below the cut).
  - **Rule for every parent form**: hold each group tree as `unknown` in the form's value type (`group: tree as unknown` in `defaultValues`) and keep the full Zod schema as the form-level validator. Typed `form.Field name="key"` and `form.getFieldMeta('group.members[1].members[1].members')` then type-check (probe + test). `withForm` should stay usable for the flat sections: in the probe, a `withForm` bound to the cut options type-checked except the `${string}` path (unverified for real flat sections until ticket 02).
  - Proven: `field.removeValue(i)` exists and works. A form-level `onChange` Zod validator puts an empty third-level group's error on `group.members[1].members[1].members`, and it renders inside that group only (`rule-group.test.tsx`).

## Workarounds

- `pnpm` is not on PATH. Plain `corepack pnpm` resolves pnpm 12.25.1, which corepack 0.34 cannot start: it looks for `bin/pnpm.cjs` and pnpm 12 ships `.mjs`. Use `corepack pnpm@10.20.0 <cmd>` (lockfile v9; `install --frozen-lockfile` is clean).
- `pnpm lint` / `pnpm check` fail with `'eslint' is not recognized`. `eslint` is only a peer of `@tanstack/eslint-config`. pnpm installs it at 10.2.0 but does not link it into `.bin`. Until Open item 1 is settled, lint with `node node_modules/.pnpm/eslint@10.2.0_jiti@2.6.1/node_modules/eslint/bin/eslint.js`.
- `pnpm dev` hung silently with no output. Cause: `@tanstack/devtools-vite` starts its event bus on port 4206, which falls in a Windows reserved range on this machine (`netsh interface ipv4 show excludedportrange protocol=tcp` lists 4153-4252). `listen` fails with `EACCES`, and `@tanstack/devtools-event-bus` 0.4.1 only retries on `EADDRINUSE`, so its start promise never settles. Fix in `vite.config.ts`: `devtools({ eventBusConfig: { port: 0 } })`, which lets the OS pick the port. After the fix `/code-challenge/feature-flag-form` returns 200.
- The working tree was checked out as CRLF before `.gitattributes` (`eol=lf`) landed. `prettier --check` then flags 38 files. With `--end-of-line auto` it flags 14 (starter shadcn/ui files, md, json). That is base state, not touched.

## Open

- [ ] 1. Add `eslint` as a direct devDependency (`pnpm add -D eslint@10.2.0`, same version as the lockfile already holds) so `pnpm lint`/`pnpm check` work on the grader's machine. This needs approval because it adds to `package.json`.
- [ ] 2. `pnpm format` fails on 14 starter files. Either run `pnpm check` once (a style-only commit) or leave them. Decide before ticket 07's clean build.

## Log
- 12-01 night: NOTES.md started with Production notes (Monaco CDN, `pnpm audit` 180 advisories grouped by origin, TanStack Start XSS + Zod advisories, no unsafe HTML, build 692 KB, devtools stripped). Researched; nothing upgraded.

- 2026-12-01: ticket 01. Installed with corepack pnpm@10.20.0. Format hook proven on `src/lib/utils.ts`, and the Stop hook blocked on a planted TS2322 and cleared after the fix. Fixed two base errors (an unused `GalleryVerticalEnd` import failing tsc, an inline type import failing eslint) and the `pnpm dev` hang (devtools event-bus port, see Workarounds). Recursive Group spike: three levels, add/remove, nested error path, 1 jsdom test (verified it fails without `.min(1)` and with a wrong path). Chose a plain `form` + `name` component over `withForm`/`withFieldGroup` because of TS2589.
