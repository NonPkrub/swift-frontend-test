# Frontend progress

The log for this half. It ships with the frontend repo. Read it at the start of a session and update it before stopping: rewrite **Now**, tick **Done**, and add one **Log** line, newest first.

## Now
- Not started. Next: install with pnpm, prove the frontend halves of the format and Stop hooks, and spike a recursive TanStack Form group (`withForm` recursion is unproven in the docs).
- Tickets: `.scratch/feature-flag-editor/issues/` in the workspace (01-07). Spec: `.scratch/feature-flag-editor/spec.md`.

## Done
- [ ] Install + recursive-group spike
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
- Each rule, group and condition gets `crypto.randomUUID()` as its React key.

## Open
- [ ] `CLAUDE.md` here says recursive groups use `z.lazy`; the spec says Zod 4's getter form. The spike settles which, then fix whichever is wrong.

## Log
- (none yet)
