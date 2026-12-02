// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import type * as FieldErrorModule from './field-error'
import { FlagEditor } from './flag-editor'

vi.mock('@monaco-editor/react', () => ({
  Editor: ({ value }: { value?: string }) => (
    <pre data-testid="json-preview">{value}</pre>
  ),
}))

// A render counter: every field that can show an error calls fieldError each time its render
// function runs, so this records which of those fields re-rendered, by path. That covers the flag
// key, every variation, and every rule's serve, percentage, groups and conditions.
const rendered: Array<string> = []
vi.mock('./field-error', async (importOriginal) => {
  const actual = await importOriginal<typeof FieldErrorModule>()
  return {
    ...actual,
    fieldError: (...args: Parameters<typeof actual.fieldError>) => {
      rendered.push(args[0].name)
      return actual.fieldError(...args)
    },
  }
})

const type = (input: HTMLElement, value: string) =>
  fireEvent.change(input, { target: { value } })
const click = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }))
const rule = (n: number) => screen.getByRole('group', { name: `Rule ${n}` })
const status = () => screen.getByRole('status').textContent
const preview = () => screen.getByTestId('json-preview').textContent

// The brief: an efficient deeply nested form, with no needless re-renders.
test('typing in a nested condition re-renders that field only, valid or not', () => {
  render(<FlagEditor />)
  // Rule 1 gets a nested group, and a second rule exists beside it.
  click('Add group to Group 1')
  type(
    within(rule(1)).getByLabelText('Group 1.1 condition 1 attribute'),
    'role',
  )
  const value = within(rule(1)).getByLabelText('Group 1.1 condition 1 value')
  type(value, 'admin')
  click('Add rule')
  type(within(rule(2)).getByLabelText('Group 1 condition 1 attribute'), 'email')
  type(within(rule(2)).getByLabelText('Group 1 condition 1 value'), 'a@b.c')
  type(within(rule(2)).getByLabelText('Rule 2 Serve'), 'off')
  expect(status()).toBe('No problems')
  const edited = 'rules[0].group.members[1].members[0].value'

  // Valid to valid: the preview follows, and no other field renders.
  rendered.length = 0
  type(value, 'admins')
  expect(rendered).toEqual([edited])
  expect(preview()).toContain("role == 'admins'")

  // Valid to invalid and back: the problem count changes too, and still no other field renders.
  rendered.length = 0
  type(value, '')
  expect(status()).toBe('1 problem: preview shows the last valid flag')
  type(value, 'owner')
  expect(status()).toBe('No problems')
  expect(rendered).toEqual([edited, edited])
  expect(preview()).toContain("role == 'owner'")
})
