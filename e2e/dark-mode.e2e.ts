import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const PAGE = '/code-challenge/feature-flag-form'

async function pageLuminance(page: Page) {
  return page.evaluate(() => {
    const ctx = document.createElement('canvas').getContext('2d')!
    let el: Element | null = document.querySelector('form')
    while (el) {
      ctx.clearRect(0, 0, 1, 1)
      // Browsers may report oklch(); painting it reads it back as sRGB bytes.
      ctx.fillStyle = getComputedStyle(el).backgroundColor
      ctx.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = Array.from(ctx.getImageData(0, 0, 1, 1).data)
      if (a === 255) {
        const [lr, lg, lb] = [r, g, b].map((v) => {
          const c = v / 255
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb
      }
      el = el.parentElement
    }
    throw new Error('no element with an opaque background above the form')
  })
}

async function expectDark(page: Page) {
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await expect(page.locator('.monaco-editor').first()).toHaveClass(/vs-dark/, {
    timeout: 30_000,
  })
  expect(await pageLuminance(page)).toBeLessThan(0.2)
}

test('the theme toggle turns the page and the preview dark', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto(PAGE)
  await expect(page.locator('.monaco-editor').first()).not.toHaveClass(
    /vs-dark/,
    { timeout: 30_000 },
  )
  expect(await pageLuminance(page)).toBeGreaterThan(0.5)

  // The starter's toggle cycles Auto -> Light -> Dark; its text names the mode.
  const toggle = page
    .getByRole('button')
    .filter({ hasText: /^(Auto|Light|Dark)$/ })
  await toggle.click()
  await expect(toggle).toHaveText('Light')
  await toggle.click()
  await expect(toggle).toHaveText('Dark')
  await expectDark(page)

  await page.setViewportSize({ width: 390, height: 844 })
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

test('"Auto" follows a dark operating system', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto(PAGE)
  await expectDark(page)
})
