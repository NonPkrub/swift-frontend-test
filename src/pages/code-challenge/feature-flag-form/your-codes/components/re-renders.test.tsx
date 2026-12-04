// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import type * as FieldErrorModule from './field-error'
import { FlagEditor } from './flag-editor'

afterEach(cleanup)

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

test('typing in a nested condition re-renders that field only, valid or not', () => {
  render(<FlagEditor />)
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

  rendered.length = 0
  type(value, 'admins')
  expect(rendered).toEqual([edited])
  expect(preview()).toContain("role == 'admins'")

  rendered.length = 0
  type(value, '')
  expect(status()).toBe('1 problem: preview shows the last valid flag')
  type(value, 'owner')
  expect(status()).toBe('No problems')
  expect(rendered).toEqual([edited, edited])
  expect(preview()).toContain("role == 'owner'")
  // It builds three nested groups in jsdom: about 2.5 s alone, past the 5 s default on a
  // loaded machine, so it gets its own limit.
}, 15_000)

test('typing a percentage-rollout weight re-renders that weight and the total only', () => {
  render(<FlagEditor />)
  type(within(rule(1)).getByLabelText('Rule 1 Serve mode'), 'percentage')

  rendered.length = 0
  type(within(rule(1)).getByLabelText('Rule 1 Weight for on'), '40')
  expect([...rendered].sort()).toEqual([
    'rules[0].serve.weights',
    expect.stringMatching(/^rules\[0\]\.serve\.weights\.[\w-]+$/),
  ])
})
