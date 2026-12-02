import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

// Native HTML drag-and-drop moves a rule; the Up/Down buttons still work after it.

type Output = {
  flags: Record<string, { targeting?: Array<{ query: string }> }>
}

// Monaco keeps its text in an editor model, not in the page's markup.
async function queries(page: Page) {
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
  const output = JSON.parse((await text.jsonValue()) as string) as Output
  return output.flags['my-new-feature'].targeting?.map((rule) => rule.query)
}

test('dragging a rule reorders the preview, and Up/Down still work', async ({
  page,
}) => {
  await page.goto('/code-challenge/feature-flag-form')
  expect(await queries(page)).toEqual(["group == 'beta'"])

  // A second rule with its own query.
  await page.getByRole('button', { name: 'Add rule' }).click()
  const rule1 = page.getByRole('group', { name: 'Rule 1' })
  const rule2 = page.getByRole('group', { name: 'Rule 2' })
  await rule2
    .getByLabel('Group 1 condition 1 attribute', { exact: true })
    .fill('role')
  await rule2
    .getByLabel('Group 1 condition 1 value', { exact: true })
    .fill('admin')
  // The preview shows only a valid flag, so the new rule needs a variation to serve.
  await rule2.getByLabel('Rule 2 Serve').selectOption('on')
  expect(await queries(page)).toEqual(["group == 'beta'", "role == 'admin'"])

  // Dragging from inside an input selects text; it does not move the rule.
  await rule2.getByLabel('Rule 2 name').dragTo(rule1)
  expect(await queries(page)).toEqual(["group == 'beta'", "role == 'admin'"])

  // Drag rule 2's handle onto rule 1: rule 2 takes the first place.
  await rule2.getByTitle('Drag to reorder').dragTo(rule1)
  await expect
    .poll(() => queries(page))
    .toEqual(["role == 'admin'", "group == 'beta'"])

  // The buttons still move rules after a drag.
  await page.getByRole('button', { name: 'Move rule 2 up' }).click()
  expect(await queries(page)).toEqual(["group == 'beta'", "role == 'admin'"])
  await page.getByRole('button', { name: 'Move rule 1 down' }).click()
  expect(await queries(page)).toEqual(["role == 'admin'", "group == 'beta'"])
})
