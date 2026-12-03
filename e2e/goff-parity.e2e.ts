import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// Monaco keeps its text in an editor model, not in the page's markup.
async function preview(page: Page) {
  const text = await page.waitForFunction(
    () =>
      (
        window as unknown as {
          monaco?: {
            editor: { getModels: () => Array<{ getValue: () => string }> }
          }
        }
      ).monaco?.editor
        .getModels()[0]
        ?.getValue() ?? null,
    undefined,
    { timeout: 30_000 },
  )
  return JSON.parse((await text.jsonValue()) as string) as unknown
}

test('track events, version, metadata and a percentage rollout reach the preview', async ({
  page,
}) => {
  await page.goto('/code-challenge/feature-flag-form')
  // The preview loads on the client only, so once it shows, the page is hydrated.
  await preview(page)
  await page.getByRole('checkbox', { name: 'Track events' }).uncheck()
  await page.getByLabel('Version').fill('1.2.0')
  await page.getByRole('button', { name: 'Add metadata' }).click()
  await page.getByLabel('Metadata 1 key').fill('owner')
  await page.getByLabel('Metadata 1 value').fill('team-a')
  await page.getByLabel('Rule 1 Serve mode').selectOption('percentage')
  await page.getByLabel('Rule 1 Weight for on').fill('30')
  await page.getByLabel('Rule 1 Weight for off').fill('70')

  await expect
    .poll(() => preview(page))
    .toEqual({
      flags: {
        'my-new-feature': {
          variations: { on: true, off: false },
          targeting: [
            { query: "group == 'beta'", percentage: { on: 30, off: 70 } },
          ],
          defaultRule: { variation: 'off' },
          metadata: { owner: 'team-a' },
          trackEvents: false,
          version: '1.2.0',
        },
      },
    })
})
