// Shared Tailwind classes, so every control in the editor sizes and focuses the same way.

// 44px touch targets on phones, the starter's 32px from `sm` up where a mouse is likely.
export const tap = 'h-11 sm:h-8'

// Native selects (no select in the starter's kit), matched to the starter's Input.
export const selectClass = `${tap} block w-full rounded-lg border border-input bg-background px-2 text-base sm:text-sm aria-invalid:border-destructive`

// The starter's focus ring is a 50%-alpha grey (about 1.5:1 on white). This outline uses the
// text color instead (19.8:1 light, 19:1 dark) and covers native selects and the checkbox too.
export const focusRing =
  '[&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-solid [&_:focus-visible]:outline-foreground'
