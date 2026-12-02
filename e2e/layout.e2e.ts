import { expect, test } from '@playwright/test'

// The editor at a phone width and a desktop width: no sideways scrolling, touch-sized controls on
// the phone, and a screenshot of each for the README (docs/screenshots/).
const sizes = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 900 },
]

for (const { name, width, height } of sizes) {
  test(`the editor fits a ${name} screen (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/code-challenge/feature-flag-form')
    await expect(page.locator('.monaco-editor')).toBeVisible({
      timeout: 30_000,
    })

    const page_ = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }))
    expect(page_.scrollWidth).toBeLessThanOrEqual(page_.clientWidth)

    if (name === 'phone') {
      // Every button, field and select in the form is at least 44px tall for a thumb.
      const heights = await page
        .locator('form :is(button, input:not([type=checkbox]), select)')
        .evaluateAll((elements) =>
          elements.map((element) => element.getBoundingClientRect().height),
        )
      expect(heights.length).toBeGreaterThan(10)
      expect(Math.min(...heights)).toBeGreaterThanOrEqual(44)

      // Show the phone layout with a nested group and its errors revealed.
      await page.getByRole('button', { name: 'Add group to Group 1' }).click()
      await page.getByRole('button', { name: 'Show problems' }).click()
      await expect(page.getByRole('status')).toHaveText(
        '2 problems: preview shows the last valid flag',
      )
    }

    // A viewport as tall as the page, so the capture needs no scrolling: scrolling would shift
    // the sticky preview in a desktop capture.
    const fullHeight = await page.evaluate(
      () => document.documentElement.scrollHeight,
    )
    await page.setViewportSize({ width, height: fullHeight })
    await page
      .locator('section', {
        has: page.getByRole('heading', {
          name: 'Feature Flag Editor',
          exact: true,
        }),
      })
      // Only rewrite the committed PNGs when asked (SCREENSHOTS=1), so a plain
      // `pnpm e2e` never leaves changed files behind.
      .screenshot(
        process.env.SCREENSHOTS
          ? {
              path: `docs/screenshots/editor-${name}.png`,
              // Hide the dev-only TanStack Devtools button and panel in the
              // README shots; the CSS applies only while capturing.
              style:
                '[aria-label="Open TanStack Devtools"], #tanstack_devtools { display: none !important; }',
            }
          : {},
      )
  })
}
