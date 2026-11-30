# Frontend: Feature Flag Editor

Brief + rubric: `src/pages/code-challenge/feature-flag-form/README.md`. Required output shape: `assignment.tsx` (`expected.json`).
Rubric /20: targeting rules (recursive groups, roles) **7** · tanstack form + zod **5** · structure **4** · JSON preview + errors **4**.

## Where code goes
Entry point: `src/pages/code-challenge/feature-flag-form/your-codes/index.tsx`. Keep everything for the challenge under `your-codes/`:
```
your-codes/
  index.tsx            page: form + preview side by side
  schema/              zod schemas (single source of truth), types via z.infer
  logic/               pure functions: defaults, toOutput(form) -> expected.json shape, query builder
  components/          UI only: metadata, variations, rule-group (recursive), rule-row, json-preview
  *.test.ts            Vitest next to the logic it tests
```
UI components hold no business logic; logic files import nothing from React.

## Rules
- Form state: `@tanstack/react-form` only (`useForm`, `form.Field`, array fields with `mode="array"` + `pushValue`/`removeValue`). No `useState` copies of form data.
- Validation: Zod via the form's `validators` (onChange for fields, onSubmit for the whole flag). Recursive groups use `z.lazy`. Cross-field checks (a targeting/default variation must exist in `variations`) use `superRefine` with a precise `path` so the error lands on the right field.
- Live preview: `form.Subscribe` with a `selector` → `toOutput(values)` → `@monaco-editor/react` read-only JSON. Don't re-render the whole form on every keystroke.
- Output must match `expected.json` exactly: `{ "flags": { "<key>": { variations, targeting[], defaultRule } } }`. Test `toOutput` against that sample.
- Errors: show under the field that failed, plus a count/summary near the preview.
- Styling: Tailwind + existing shadcn components in `src/components/ui`. Prettier style is `semi: false`, `singleQuote: true` (the hook applies it).
- Path alias `#/` = `src/`.
- Drag & drop of rules is a bonus. Only after everything else works, and ask before adding a dnd library.

## Commands
`pnpm dev` · `pnpm test` · `pnpm lint` · `pnpm check` (format + lint fix) · `pnpm build` (run before shipping).
