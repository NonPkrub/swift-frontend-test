import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

// Every step here uses the keyboard only: Tab / Shift+Tab to move, typing, arrows in selects,
// Enter and Space on buttons. No clicks.

type Output = {
  flags: Record<
    string,
    { targeting?: Array<{ query: string; variation: string }> }
  >
}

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
  return JSON.parse((await text.jsonValue()) as string) as Output
}

const queries = async (page: Page) =>
  (await preview(page)).flags['my-new-feature'].targeting?.map(
    (rule) => rule.query,
  )

const isFocused = (target: Locator) =>
  target.evaluate((element) => element === document.activeElement)

// Presses Tab (or Shift+Tab) until the target has focus, then checks the focus is visible.
async function tabTo(page: Page, target: Locator, key = 'Tab', check = true) {
  for (let presses = 0; presses < 250; presses++) {
    if (await isFocused(target)) {
      if (check) await expectVisibleFocus(page)
      return
    }
    await page.keyboard.press(key)
  }
  throw new Error(`${key} never reached ${target.toString()}`)
}

// A visible focus indicator: a solid outline at least 2px wide around the focused element.
async function expectVisibleFocus(page: Page) {
  const outline = await page.evaluate(() => {
    const style = getComputedStyle(document.activeElement as Element)
    return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) }
  })
  expect(outline.style).toBe('solid')
  expect(outline.width).toBeGreaterThanOrEqual(2)
}

test('every editing action works from the keyboard alone, with visible focus', async ({
  page,
}) => {
  await page.goto('/code-challenge/feature-flag-form')
  expect(await queries(page)).toEqual(["group == 'beta'"])

  // Add a rule.
  await tabTo(page, page.getByRole('button', { name: 'Add rule' }))
  await page.keyboard.press('Enter')
  const rule2 = page.getByRole('group', { name: 'Rule 2' })
  await expect(rule2).toBeVisible()

  // Edit its condition: type the attribute, pick an operator with the arrows, type the value.
  await tabTo(
    page,
    rule2.getByLabel('Group 1 condition 1 attribute', { exact: true }),
    'Shift+Tab',
  )
  await page.keyboard.type('role')
  await page.keyboard.press('Tab')
  await expectVisibleFocus(page)
  await page.keyboard.press('ArrowDown') // equals -> not equals
  await page.keyboard.press('Tab')
  await page.keyboard.type('admin')
  await tabTo(page, rule2.getByLabel('Rule 2 Serve'), 'Shift+Tab')
  await page.keyboard.press('ArrowDown') // "Choose a variation" -> on
  expect(await queries(page)).toEqual(["group == 'beta'", "role != 'admin'"])

  // Add a nested group, fill its condition, then remove the group with Space.
  await tabTo(page, rule2.getByRole('button', { name: 'Add group to Group 1' }))
  await page.keyboard.press('Enter')
  await tabTo(
    page,
    rule2.getByLabel('Group 1.1 condition 1 attribute', { exact: true }),
    'Shift+Tab',
  )
  await page.keyboard.type('group')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.type('beta')
  expect(await queries(page)).toEqual([
    "group == 'beta'",
    "role != 'admin' and (group == 'beta')",
  ])
  await tabTo(
    page,
    rule2.getByRole('button', { name: 'Remove Group 1.1', exact: true }),
  )
  await page.keyboard.press('Space')
  await expect(rule2.getByRole('group', { name: 'Group 1.1' })).toHaveCount(0)
  expect(await queries(page)).toEqual(["group == 'beta'", "role != 'admin'"])

  // Move rule 2 up. Focus follows it to the top, where "down" is the button left to press.
  await tabTo(
    page,
    page.getByRole('button', { name: 'Move rule 2 up' }),
    'Shift+Tab',
  )
  await page.keyboard.press('Enter')
  expect(await queries(page)).toEqual(["role != 'admin'", "group == 'beta'"])
  expect(
    await isFocused(page.getByRole('button', { name: 'Move rule 1 down' })),
  ).toBe(true)
  await expectVisibleFocus(page)

  // The preview is reachable, shows focus on its frame (Monaco's own focus target is a hidden
  // element), and Tab leaves it again: no keyboard trap.
  const editor = page.getByRole('textbox', { name: 'JSON preview' })
  await tabTo(page, editor, 'Tab', false)
  const frameOutline = await editor.evaluate(
    (element) =>
      getComputedStyle(element.closest('section')?.parentElement as Element)
        .outlineStyle,
  )
  expect(frameOutline).toBe('solid')
  await page.keyboard.press('Tab')
  expect(await isFocused(editor)).toBe(false)
})
