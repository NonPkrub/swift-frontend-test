import { expect, test } from '@playwright/test'

// The brief's expected.json, typed out by hand from assignment.tsx.
const expected = {
  flags: {
    'my-new-feature': {
      variations: { on: true, off: false },
      targeting: [
        { query: "group == 'beta'", percentage: 50, variation: 'on' },
      ],
      defaultRule: { variation: 'off' },
    },
  },
}

test('the preview shows expected.json on first load', async ({ page }) => {
  await page.goto('/code-challenge/feature-flag-form')

  // Monaco keeps its text in an editor model, not in the page's markup.
  // It loads from a CDN, so wait until the model exists.
  const preview = await page.waitForFunction(
    () => {
      const monaco = (
        window as unknown as {
          monaco?: {
            editor: { getModels: () => Array<{ getValue: () => string }> }
          }
        }
      ).monaco
      return monaco?.editor.getModels()[0]?.getValue() ?? null
    },
    undefined,
    { timeout: 30_000 },
  )

  expect(JSON.parse((await preview.jsonValue()) as string)).toEqual(expected)
})

test('the page shows only the editor, not the brief', async ({ page }) => {
  await page.goto('/code-challenge/feature-flag-form')
  await expect(
    page.getByRole('heading', { name: 'Feature Flag Editor', exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {
      name: 'Coding Challenge: The Feature Flag Editor',
    }),
  ).toHaveCount(0)
})

test('no sidebar: a slim header holds only the theme toggle', async ({
  page,
}) => {
  await page.goto('/code-challenge/feature-flag-form')
  await expect(
    page.getByRole('button', { name: 'Toggle Sidebar' }),
  ).toHaveCount(0)
  await expect(
    page.getByRole('link', { name: 'The Feature Flag Editor' }),
  ).toHaveCount(0)
  const header = page.getByRole('banner')
  await expect(header.getByRole('button')).toHaveCount(1)
  await expect(header.getByRole('button')).toHaveText(/^(Auto|Light|Dark)$/)
})
