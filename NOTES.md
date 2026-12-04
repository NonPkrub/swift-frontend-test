# Frontend notes

Decisions a reviewer should know. Each one says what was chosen and why. The challenge code is in `src/pages/code-challenge/feature-flag-form/your-codes/`, and paths below start from that folder unless they start with `src/`. The session log, with every workaround in detail, is [`PROGRESS.md`](PROGRESS.md).

## Structure

The code sits in three folders.

| Folder        | Holds                                                                                                   | Imports React |
| ------------- | ------------------------------------------------------------------------------------------------------- | ------------- |
| `schema/`     | The Zod schemas. Types come from `z.infer`, so each shape is written once.                              | No            |
| `logic/`      | Pure functions: `toOutput`, `buildQuery`, and the factories that make new rows.                         | No            |
| `components/` | The form, the preview and the form hook. They read `schema/` and `logic/`, and nothing reads them back. | Yes           |

- `toOutput(flag)` in `logic/to-output.ts` turns the form values into the JSON the preview shows. `buildQuery(group)` in `logic/query.ts` turns a rule's root Group into its query string. Both are pure, so the unit tests call them with plain objects and no React.
- `schema/operators.ts` holds the one `OPERATORS` table. Each row gives an operator's label and what it compares against: one value, a comma-separated list, or nothing. The Zod operator enum, the "value required" check, `buildQuery` and the operator select all read this table. The code branches on a row's `input` value, never on a single operator. A new operator is one new row.
- Each variation, rule, group and condition gets an id from `crypto.randomUUID()` when it is created. React keys use that id, so a row keeps its state when the rows above it move. Ids never reach the output.

## Recursive groups

### The schema

`schema/group.ts` defines a Group with a Zod 4 getter. The getter `members` returns an array of conditions and groups, and inside it the group schema refers to itself. I used the getter and not `z.lazy` because `z.infer` still gives a recursive `Group` type with it. The getter needs its return type written out, or TypeScript stops with TS7023, because the getter's type refers to itself.

Members are a `z.discriminatedUnion('kind', [conditionSchema, groupSchema])`. An error deep in the tree keeps its full path, such as `rules[0].group.members[1].members[1].members[0].value`. A test checks a path three groups deep.

### The form

`RuleGroup({ form, name, label, onRemove })` in `components/rule-group.tsx` is a plain component. It renders the array field `${name}.members` and calls itself for each nested group with `name` set to `${name}.members[i]`. Only the path string changes with depth.

I did not use TanStack Form's `withForm` or `withFieldGroup` helpers. TanStack types every field name with `DeepKeys<values>`, which has no depth limit. A typed form whose values contain the recursive `Group` fails with TS2589, "type instantiation is excessively deep", on every `form.Field`, even on `name="key"`. `withFieldGroup` has a second problem. A member is `Condition | Group`, so it is never a key typed as a Group.

So the form's value type, `FlagValues` in `components/use-flag-form.ts`, holds each rule's group tree as `unknown`. The full Zod schema still validates the whole tree on every change, so the runtime check is complete. Only the static typing stops at the tree. The preview gets its `Flag` type back from `flagSchema.safeParse(values)`, with no cast. `RuleGroup` takes the form as `AnyForm`, a type with only `Field`, so a typed parent form can pass itself in.

The form's validator is `{ '~standard': flagSchema['~standard'] }`, the Standard Schema interface of the Zod schema, typed against `FlagValues`. That interface is all TanStack calls. I did not pass the Zod object itself for two reasons. TanStack's dev tools run `JSON.stringify` on the form options, and the recursive schema is circular, so the dev server crashed. The Zod type there also brought TS2589 back on every rule field's error type.

### Casts and `any`

The app code has one cast and one `any` type. Each is safe for the reason given.

- `Object.keys(OPERATORS) as [Operator, ...Operator[]]` in `schema/group.ts`. TypeScript types `Object.keys` as `string[]` on purpose, and `z.enum` needs a non-empty tuple of the literal keys. At runtime the array is exactly the table's keys, and the first test in `logic/query.test.ts` pins that list.
- `AnyForm` in `components/rule-group.tsx` passes `any` for all 12 type arguments of `ReactFormExtendedApi`, because the typed form fails with TS2589 (above). So the render props in `rule-group.tsx` and `condition-row.tsx` read `field.state.value` as `any`. The two reads that the code branches on are annotated with their real types, `Group['members'] | undefined` and `Operator | undefined`. The others pass a string from an input to `handleChange`. The form-level Zod schema checks the whole tree on every change, and the preview parses it again before printing, so a wrong shape shows as an error and never reaches the output.
- Gone after review: `values as Flag` (the preview now uses `flagSchema.safeParse`), `e.target.value as FlagType` (the type select looks the value up in `flagTypes`), and `as Issues` in `field-error.tsx` (TanStack already types the form validator's result as field name to issues, so the parameter is typed with that shape).
- Tests cast `JSON.parse` results and `window.monaco` to the shape they read. A wrong shape fails the test.

## Output format and the GoFeatureFlag differences

The preview runs `flagSchema.safeParse(values)` on every change. When the whole schema passes, it prints `toOutput` of the parsed flag through `JSON.stringify(..., null, 2)` in a read-only Monaco editor. On first load it equals the brief's `expected.json`, which is in `assignment.tsx`. While the form is invalid, the preview keeps the last valid output (see "When errors show").

The output follows `expected.json`, not real GoFeatureFlag, in two places. The rubric grades "output matches the requirements", and `expected.json` is the requirement. The decision is recorded in [ADR 0002](docs/adr/0002-match-expected-json-over-real-gofeatureflag.md).

|                    | This editor, as in `expected.json`                                                                                                          | Real GoFeatureFlag                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Rollout            | `"percentage": 50` beside `"variation": "on"` when a rule serves one variation. A percentage rollout (see below) prints GoFeatureFlag's map | A map from variation to percent in place of `variation`: `{ "on": 50, "off": 50 }` |
| Strings in a query | Single quotes: `group == 'beta'`                                                                                                            | Double quotes: `group == "beta"`                                                   |

Other output rules:

- In a query, numbers and `true` or `false` are written bare. Anything else is written in single quotes.
- `in` takes a comma-separated list and prints it as `role in ['admin', 'owner']`.
- `pr` (is present) takes no value and prints as `email pr`.
- `not` takes one value and prints as `role not 'admin'`, as GoFeatureFlag's editor does (with our single quotes).
- Only nested groups get parentheses, so a rule with one condition prints exactly `group == 'beta'`.
- The flag key takes any characters, such as `My Flag` or `checkout/new-flow`. It is required and must not be blank or only spaces ("Enter a flag key"). This matches GoFeatureFlag, which accepts any flag name, and a JSON key can be any string. Swift's brief does not set a key format; `expected.json` only shows `my-new-feature`.
- An optional key appears only when it carries something. `targeting` appears when there is a rule, `metadata.description` when there is a description, and `disable: true` when the flag is turned off.
- Rule names show in the form only, because `expected.json` has no rule name.

## Closer to GoFeatureFlag

GoFeatureFlag's own editor (https://gofeatureflag.org/editor) offers more than the brief asks for. The features below bring this editor closer to it, with the output shapes measured in that editor. Each one is opt-in: its key appears in the output only after you use it, so the first load still equals `expected.json`, and the tests that pin it stay unchanged.

| Feature                                                                         | Output when used                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Track events checkbox, on by default, by Enabled                                | `"trackEvents": false`, only while it is off. Written after `disable`                                                                                                                                                                                                                                                |
| Version field, by Enabled                                                       | `"version": "1.2.0"`, trimmed, only when not blank. Written last                                                                                                                                                                                                                                                     |
| Metadata rows (key and value) under Description                                 | `"metadata": { "owner": "team-a" }`, after `description` when both are set, only when it has an entry. A key is required, unique, and not `description`, which the Description field owns                                                                                                                            |
| Operator `not`, one new row in the `OPERATORS` table                            | `role not 'admin'` in the query. Nothing else changed: the enum, the value check, the query builder and the operator select all read the table                                                                                                                                                                       |
| Flag type `json`: each value is a textarea                                      | The parsed value, such as `"on": { "color": "red" }`. A value that does not parse shows "Enter valid JSON". Switching type still clears values that no longer fit; `true`, `false` and numbers are JSON, so they stay                                                                                                |
| Serve mode "variation" for each rule and the default rule (the first-load mode) | As before: `"variation": "on"`, and a rule's optional single `"percentage": 50` before it                                                                                                                                                                                                                            |
| Serve mode "percentage rollout"                                                 | `"percentage": { "on": 30, "off": 70 }` in place of `variation`, for a rule or as `defaultRule: { "percentage": … }`. One whole-number weight from 0 to 100 per variation, adding up to 100 (the error sits under the weights). It starts split evenly, so the flag stays valid on the switch                        |
| Serve mode "progressive rollout"                                                | `"progressiveRollout": { "initial": { "variation", "percentage", "date" }, "end": { … } }` in place of `variation`, for a rule or the default. Dates come from `<input type="datetime-local">` (local time) and print as ISO in UTC; the end date must come after the initial date. It starts at 0% and ends at 100% |

The serve mode is a Zod discriminated union on `kind` (`schema/serve.ts`): `variation`, `percentage` or `progressive`, each holding only its own fields. A rule's union and the default rule's share the last two; only a rule's `variation` member has the single percentage. Changing the mode replaces the whole serve with a fresh one for the new mode (`newServe` in `logic/factories.ts`), so no field of the old mode is left behind. Percentage weights are keyed by variation id, so renaming a variation keeps its weight; a variation added later has no weight yet and counts as 0. The checks that need the variations or two dates (`serveIssues`) run in the flag's `superRefine`, once for each rule and once for the default.

What stays different on purpose:

- The rule `name` is not in the output, because `expected.json` has no rule name.
- The output keeps the brief's `{ "flags": { "<key>": … } }` wrapper.
- A rule that serves one variation keeps the brief's single-number `"percentage": 50` beside `"variation"` (ADR 0002).

**Download.** A Download button beside the preview saves the output as `flags.json`. The preview and the button read the same `outputText` function, so the file always matches the preview. The button is off while the form has problems, because the preview then shows the last valid flag, not what the form holds, and a file that silently differs from the form would surprise.

## Group and Role

The brief asks for "Group & Role management" and does not define either word. I read both as parts of a targeting query, because the editor's output is a flag config.

- A Group is a bracket of conditions and nested groups, joined by one combinator, `and` or `or`. Groups nest to any depth. Each rule has one root group, and each nested group prints in parentheses. One test builds `group == 'beta' and (role == 'admin' or (group == 'beta' and email ew '@acme.com'))`.
- A Role is an attribute that a condition tests, such as `role == 'admin'`. The attribute field suggests `role`, `group`, `email` and `targetingKey`, and it accepts any other name. I did not build a role list or permissions, because `expected.json` has no field for them.

## When errors show

- Every change runs the whole Zod schema. Each issue carries its path, so its message shows under the matching control.
- A message shows once its field is touched. A fresh form shows no errors.
- **Show problems** submits the form. Submitting touches every field, so every message shows, and focus moves to the first invalid control.
- Three kinds of error show on an untouched field, because they come from editing a different field. One is a rule or default that points at a renamed or removed variation. Another is a group left empty after its last member was removed. The third is a duplicate variation name: it shows on every copy, including the one you did not type in, so the problem count always matches the messages a submit reveals.
- A duplicate variation name puts its error on every copy, and every copy shows it, touched or not.
- The problem count beside the preview counts every field that has an issue, touched or not. The count equals the number of messages that **Show problems** reveals.
- The preview shows only output that passed the Zod schema. Swift's brief asks for Zod validation "at every level before it becomes output", so an invalid form never prints JSON such as `"flags": { "": ... }` or `"query": " == ''"`. While there is a problem, the preview keeps the last valid flag and the status beside it says so: "2 problems: preview shows the last valid flag". My first plan kept showing the invalid output with a count next to it. The brief's rule wins over that plan.

## Re-renders

The brief asks for a deeply nested form with no needless re-renders. `components/re-renders.test.tsx` checks it. With two rules and a nested group, typing in one nested condition's value re-renders that value's field and nothing else in the form, whether the edit keeps the flag valid or makes it invalid and then valid again. The flag key, the variations, the other conditions and the other rule do not re-render. The test counts renders through `fieldError`, which every field that can show an error calls each time it renders.

- Each `form.Field` subscribes to its own field. The array fields use `mode="array"`, which re-renders only when the array's length changes, so a rule or a group re-renders its rows only when one is added, removed or moved.
- Parts that need wider state subscribe with a selector: the preview to the values, the problem count (a `form.Subscribe`) to the number of fields with an issue, `FlagEditor` to the flag type, and each variation select to the variations.
- A serve subscribes only to its mode (`kind`), and a percentage rollout's total is its own field. Typing a weight re-renders that weight and the total line, nothing else; a second test in `re-renders.test.tsx` checks it.
- The count used to sit in `FlagEditor`, so every change in the count re-rendered the whole form. The test caught it, and moving the count into its own `form.Subscribe` fixed it.
- Two wide re-renders are left on purpose. Changing the flag type re-renders the form, because every variation value input changes with it. Dragging a rule re-renders the rule list each time the pointer moves onto another rule, to draw where it will land.

## Accessibility

- The form uses native buttons, inputs, selects and a checkbox only. Tab, Enter, Space and the arrow keys work with no custom key handlers. An end-to-end test makes a full edit with the keyboard alone.
- Each control has a name that says where it is, such as "Group 1.1 condition 2 value" or "Rule 2 Serve". Each name contains the control's visible text.
- An invalid control gets `aria-invalid`, and `aria-describedby` points at its message. A screen reader then reads the error with the control.
- The problem count is a `role="status"` live region. Single field errors are not live regions, so a submit does not make one announcement per field.
- Focus shows a 2px outline in the text color, with 19.8:1 contrast in light mode and 19:1 in dark mode. The starter's focus ring is a 50% transparent grey.
- After a rule moves, focus stays on the button that moved it. At the top or bottom, where that button turns off, focus goes to the opposite button.
- A rule can also be dragged by its grip handle, with native HTML drag-and-drop: the brief asks for no new package, and a drop calls the same `field.moveValue` path as Up and Down. Drag is a mouse shortcut, so the handle is `aria-hidden` and not focusable; keyboard and screen reader users keep Up and Down. Only the handle is draggable, so selecting text in an input never starts a drag.
- On phones, controls are 44px tall and each nested group indents half as far. A test checks at 390px that no form control is under 44px, and at 390px and 1280px that the page does not scroll sideways.

## Testing

- 73 Vitest tests sit next to the code they cover. `schema/flag.test.ts` checks validation and error paths. `logic/query.test.ts` and `logic/to-output.test.ts` check the query strings and the JSON. `components/*.test.tsx` render the editor in jsdom and find controls by their accessible names. `components/re-renders.test.tsx` counts which fields re-render (see "Re-renders").
- 12 Playwright tests in `e2e/` load the real page in Chromium. They check that Download saves the previewed flag as `flags.json` and is off while there are problems, and that the page shows only the editor under a slim header with the theme toggle, the first-load output, the GoFeatureFlag features together (track events off, a version, a metadata row and a percentage rollout in the preview), the keyboard walk-through, dragging a rule (then Up and Down), the layout at 390px and 1280px, and dark mode: the theme toggle and "Auto" on a dark OS both turn the page and the Monaco preview dark, with no sideways scroll at 390px.
- The brief's `expected.json` is checked three times: `toOutput` of the sample flag (unit), the preview text after the first render (jsdom), and the text inside the real Monaco editor (Playwright).
- To check that a test can fail, I broke the code on purpose, for example by dropping the parentheses or by showing errors on untouched fields, and saw the matching test fail. `PROGRESS.md` lists each one.

## Trade-offs and known limits

### TanStack clears a field's errors when the field unmounts

TanStack Form clears a field's error meta in its unmount cleanup. A field unmounts and mounts again when a row moves into the index of a removed row, and once in React StrictMode right after it mounts. The errors then disappeared until the next change. So `fieldError` in `components/field-error.tsx` reads each message from the form validator's result, `form.state.errorMap.onChange`, which TanStack keeps by field name. Only `isTouched` comes from the field itself. A test checks that errors survive a remount under StrictMode.

### Touched state does not follow a row inside a group

When a row is removed from an array, TanStack moves the meta of each later row up one index. It rewrites only the first `[n]` in a field's path (`updateIndex` in `@tanstack/form-core` 1.28.6, `metaHelper.ts`). For the top-level arrays, `variations` and `rules`, that is the right index. Group members always sit in a nested path, such as `rules[0].group.members[2]`, so TanStack rewrites the rule index instead.

After a condition is removed, the rows below it lose their touched state. A touched error under one of them hides until that field is edited again. The message and the problem count stay correct, and **Show problems** shows the error again. I confirmed this with a throwaway test against form-core and did not patch the library.

### A moved row renders once with its old path

When the `name` of a `form.Field` changes, TanStack (react-form 1.28.6, `useField`) runs the field's render function one more time with the old path. After a remove, that path is past the end of the array, so the value is `undefined`. Each render function that reads its value returns `null` for that pass, and React then discards that render. `RuleGroup`, the operator field in `ConditionRow` and the serve mode field in `ServeFields` have this guard. TanStack types the mode as always present, so ESLint's `no-unnecessary-condition` is turned off on that one line, with the reason beside it. A test fails when the `RuleGroup` guard is removed.

### Quotes inside values are not escaped

A value that contains `'` is printed as typed, so `name == 'O'Brien'` is not a valid query. The escape syntax belongs to the rule engine, and the brief does not name one. A `Known limit:` comment marks the spot in `logic/query.ts`.

### Review findings kept on purpose

- **Role is a condition attribute, not a role list.** A condition tests any attribute of the user, as a GoFeatureFlag targeting query does, and `role` is one of the suggested names. "Group and Role" above gives the reasons.
- **Rule names are not in the output.** `expected.json` has no rule name, and the output must match it exactly ([ADR 0002](docs/adr/0002-match-expected-json-over-real-gofeatureflag.md)).
- **A value that looks like a number is written bare.** So `targetingKey == 10110` cannot be forced to the string `'10110'`. This is a known limit. A fix would be a per-condition choice between text and number.
- **Positional arguments** in `newCondition(attribute, operator, value)` and `fieldError(field, showUntouched)`. Each takes two or three arguments whose order is easy to read at the call site, and every caller is in this folder, so an options object would add more than it saves.
- **No `never` check** in `conditionQuery` (`logic/query.ts`). It branches on three cases, and the last one is the fallback, so TypeScript would not flag a fourth case. It is small and local, and the unit tests cover every case. The flag type's checks (`schema/flag.ts`) and `typedValue` (`logic/to-output.ts`) became a `Record` over the flag types when `json` was added, the fourth case this note warned about, so tsc now rejects a type that one of them misses.
- **The 12 `any` in `AnyForm`.** They come from TS2589 and are explained in "Casts and `any`".

### The JSON preview needs internet access

Monaco loads from jsDelivr at run time. See "The JSON preview loads its editor from a CDN" under Production notes.

### Changes outside `your-codes`

- `src/pages/layout.tsx` has no sidebar. The app has one page, so the starter's sidebar and its toggle were removed, and a slim header holds only the theme toggle. `src/components/app-sidebar.tsx` had no other user and is deleted; the shadcn `ui/sidebar` component stays with the rest of the UI kit. The page background used to come only from the sidebar's wrapper, so `src/styles.css` now paints it on `body` (`bg-background text-foreground`); the dark-mode tests caught the white page this would otherwise leave.
- `src/pages/code-challenge/feature-flag-form/index.tsx` renders the editor directly. The starter rendered Swift's assignment page (the brief, the tech list and `expected.json`) with the editor below it; the brief does not ask for that page to stay, so the route now shows only the Feature Flag Editor. `assignment.tsx` and `README.md` are unchanged and still in the repo.

- `src/styles.css`, while polishing errors and accessibility. The starter put its color mapping, such as `--color-border: var(--border)`, in `:root` instead of `@theme inline`. Tailwind 4 makes color classes only from `@theme`, so `border-border`, `bg-background`, `text-destructive`, `ring-ring` and the other shadcn color classes produced no CSS. Borders took the text color, and error text was never red. The fix moves the mapping into `@theme inline`, adds the light theme values the starter did not have, and gives the "auto" dark mode its dark values. `--input` is darker than shadcn's default, so field borders reach 3:1 contrast. The starter's other pages and the shadcn components now get shadcn's intended colors too. The change stays inside the theme token blocks of that one file.
- `vite.config.ts`. The dev tools event bus uses a port the OS picks, because the default 4206 made `vite dev` hang on a Windows machine. Vitest runs without the TanStack Start plugin, which loaded a second copy of React. `PROGRESS.md` Workarounds has the details.
- `src/components/app-sidebar.tsx` and `src/lib/utils.ts`. Two starter errors are fixed: an unused import that failed `tsc` and an inline type import that failed ESLint.
- `package.json`. `eslint` is a direct dev dependency, `@playwright/test` is added, and there is an `e2e` script.
- One style-only commit ran Prettier over 10 starter files, so `pnpm format` passes. Swift's brief (`src/pages/code-challenge/feature-flag-form/README.md`) keeps its original bytes and is listed in `.prettierignore`.

## Production notes

This is a local exam build. These are the known gaps and what production would change. Nothing here was changed in code, and no dependency was upgraded. The lockfile only gained `@playwright/test` and a direct `eslint` entry at the version it already held, so every starter package installs at the version the starter pinned.

### The JSON preview loads its editor from a CDN

- `@monaco-editor/react` uses `@monaco-editor/loader` 1.7.0, whose default config fetches Monaco at runtime from `cdn.jsdelivr.net/npm/monaco-editor@0.55.1/min/vs` (read in the installed package). `monaco-editor` itself is not in `node_modules`.
- So the preview needs internet access, and a strict Content-Security-Policy would have to allow jsDelivr.
- Production: add `monaco-editor` and pass it to `loader.config({ monaco })` so it is bundled and served from our own origin.

### `pnpm audit` reports 180 advisories: almost all are tooling

Grouped by the direct dependency they come through (rows add up to 181 because one advisory arrives through two dependencies):

| Via                                                                           | Advisories | Ships to the browser?                                                                                |
| ----------------------------------------------------------------------------- | ---------: | ---------------------------------------------------------------------------------------------------- |
| `shadcn` (the CLI that copies UI components)                                  |         68 | No. The starter lists it under `dependencies`, so `pnpm audit --prod` still counts it.               |
| `jsdom`, `vitest` (tests)                                                     |         36 | No                                                                                                   |
| `vite`, `@tanstack/devtools-vite`, `@tanstack/eslint-config` (build and lint) |         37 | No                                                                                                   |
| `@monaco-editor/react`                                                        |         21 | Mostly its tooling dependencies (e.g. `js-yaml`)                                                     |
| `@tanstack/react-start`, `@tanstack/react-devtools`                           |         17 | The devtools are stripped from the production build (searched `dist/client`, no devtools code found) |
| `zod`, `@tailwindcss/typography`                                              |          2 | Zod, see below                                                                                       |

Two advisories touch code that runs:

- **TanStack Start 1.167.16: [unauthenticated reflected XSS in the Start server](https://github.com/advisories/GHSA-qx66-fv34-fjm8)** (critical, fixed in 1.168.60). It is in the server, which only runs locally here. The starter's `package.json` says `"latest"`, but the lockfile pins 1.167.16. Production: update the lockfile to a patched release and rerun the tests and build.
- **Zod 4.3.6: [memory exhaustion validating oversized constrained collections](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)** (high, fixed in 4.6.6). Our Zod schema only validates the user's own form in their own browser, so the worst case is a user slowing their own tab. Production: upgrade when a server ever validates untrusted input with Zod.

### No unsafe HTML in the code

- Searched `src/` for `dangerouslySetInnerHTML`, `innerHTML`, `eval(` and `new Function(`. The only hit is the starter's theme script in `src/routes/__root.tsx`, a fixed string with no user input.
- React escapes everything else it renders, and the preview shows JSON in a read-only editor, not as HTML.

### Development only

- The dev-tools event bus listens on an OS-picked port (`eventBusConfig: { port: 0 }` in `vite.config.ts`). Its default port 4206 sits in a range Windows reserves on some machines; the listen then fails and `vite dev` hangs with no output.
- Production build: `pnpm build` succeeds. The files in `dist/client/assets` total 699 kB (JavaScript 580 kB, plus CSS and fonts) before Monaco's CDN load.
