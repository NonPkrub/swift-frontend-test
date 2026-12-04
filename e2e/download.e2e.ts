import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const PAGE = '/code-challenge/feature-flag-form'

test('Download saves the flag the preview shows, as flags.json', async ({
  page,
}) => {
  await page.goto(PAGE)
  // Wait for the preview, so the click lands after hydration.
  await expect(page.locator('.monaco-editor').first()).toBeVisible({
    timeout: 30_000,
  })

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('flags.json')
  const saved = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(saved.flags['my-new-feature'].defaultRule).toEqual({
    variation: 'off',
  })

  // An edit reaches the file, not only the preview.
  await page.getByLabel('Flag key').fill('checkout-v2')
  const [second] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download' }).click(),
  ])
  const flags = JSON.parse(await readFile(await second.path(), 'utf8')).flags
  expect(Object.keys(flags)).toEqual(['checkout-v2'])
})

test('Download is off while the form has problems', async ({ page }) => {
  await page.goto(PAGE)
  await expect(page.locator('.monaco-editor').first()).toBeVisible({
    timeout: 30_000,
  })
  await page.getByLabel('Flag key').fill('')
  await expect(page.getByRole('button', { name: 'Download' })).toBeDisabled()
})
