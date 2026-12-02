# Frontend: Feature Flag Editor

Progress and session log for this half: @PROGRESS.md. Update it before stopping.
Brief + rubric: `src/pages/code-challenge/feature-flag-form/README.md`. Required output: `expected.json` in `assignment.tsx`.
Rubric /20: targeting rules (recursive groups, roles) **7** · tanstack form + zod **5** · structure **4** · JSON preview + errors **4**.

# Decisions

- All challenge code lives under `src/pages/code-challenge/feature-flag-form/your-codes/` (entry `index.tsx`), split as `schema/` (zod, types via `z.infer`) · `logic/` (pure functions, no React imports: defaults, `toOutput`, query builder) · `components/` (UI only). Tests sit next to the logic they cover.
- Zod is the single source of truth for shape + types. Recursive groups use Zod 4's getter with an explicit return type (`get members(): z.ZodArray<...>`, see `schema/group.ts`), not `z.lazy`, and the form holds the tree as `unknown` (TS2589, see PROGRESS.md Decided); "variation must exist in variations" uses `superRefine` with an exact `path` so the error lands on that field.
- Form state only in `@tanstack/react-form` (array fields with `mode="array"`). No `useState` copies of form data.
- Preview = `useStore` on the values → `flagSchema.safeParse` → `toOutput(parsed.data)` → read-only `@monaco-editor/react`. While the form is invalid it keeps the last valid output (the brief: Zod before output).
- Drag & drop is a bonus: last, and ask before adding a dnd library.

# Gotchas

- Output must match `expected.json` exactly: `{ "flags": { "<key>": { variations, targeting[], defaultRule } } }`. `toOutput` has a Vitest test against that sample.
- Path alias `#/` = `src/`. UI kit = shadcn in `src/components/ui`. Prettier: `semi: false`, `singleQuote: true` (the hook applies it).
- Run `pnpm build` before shipping. Dev mode hides some TanStack Start errors.
