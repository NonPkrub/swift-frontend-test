// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { FlagEditor } from './flag-editor'

// Testing Library only cleans up by itself when Vitest globals are on; they are not here.
afterEach(cleanup)

// Monaco loads itself from a CDN at runtime, which jsdom cannot do. The stand-in renders the
// exact text the preview hands to the editor.
vi.mock('@monaco-editor/react', () => ({
  Editor: ({ value }: { value?: string }) => (
    <pre data-testid="json-preview">{value}</pre>
  ),
}))

const preview = () => screen.getByTestId('json-preview').textContent

test("the preview shows the brief's expected.json on first render", () => {
  render(<FlagEditor />)
  expect(preview()).toBe(`{
  "flags": {
    "my-new-feature": {
      "variations": {
        "on": true,
        "off": false
      },
      "targeting": [
        {
          "query": "group == 'beta'",
          "percentage": 50,
          "variation": "on"
        }
      ],
      "defaultRule": {
        "variation": "off"
      }
    }
  }
}`)
})

test('renaming or removing the default variation shows the error under the default rule', () => {
  render(<FlagEditor />)
  const before = preview()
  const defaultRule = screen.getByRole('group', { name: 'Default rule' })
  const offName = screen.getByLabelText('Variation 2 name')

  fireEvent.change(offName, { target: { value: 'of' } })
  expect(
    within(defaultRule).getByText('Choose one of the variations'),
  ).toBeTruthy()
  expect(preview()).toBe(before)

  fireEvent.change(offName, { target: { value: 'off' } })
  expect(
    within(defaultRule).queryByText('Choose one of the variations'),
  ).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: 'Remove variation 2' }))
  expect(
    within(defaultRule).getByText('Choose one of the variations'),
  ).toBeTruthy()
})

test('typing a name another variation already has shows the error under the typed field', () => {
  render(<FlagEditor />)
  const onName = screen.getByLabelText('Variation 1 name')

  fireEvent.change(onName, { target: { value: 'off' } })
  const describedBy = onName.getAttribute('aria-describedby')
  expect(onName.getAttribute('aria-invalid')).toBe('true')
  expect(describedBy && document.getElementById(describedBy)?.textContent).toBe(
    'Variation names must be unique',
  )
})

test('a duplicate name shows on both copies, so the count matches the messages shown', () => {
  render(<FlagEditor />)
  fireEvent.change(screen.getByLabelText('Variation 1 name'), {
    target: { value: 'off' },
  })

  const offName = screen.getByLabelText('Variation 2 name')
  expect(offName.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getAllByText('Variation names must be unique')).toHaveLength(2)
  // Both copies, plus Rule 1 now serving a variation that no longer exists.
  expect(screen.getByRole('status').textContent).toMatch(/^3 problems/)
  expect(document.querySelectorAll('p[id$="-error"]')).toHaveLength(3)
})

test('turning Track events off and filling Version add trackEvents: false and version last', () => {
  render(<FlagEditor />)
  const trackEvents = screen.getByRole('checkbox', { name: 'Track events' })
  expect((trackEvents as HTMLInputElement).checked).toBe(true)

  fireEvent.click(trackEvents)
  fireEvent.change(screen.getByLabelText('Version'), {
    target: { value: '1.2.0' },
  })
  const flag = JSON.parse(preview()).flags['my-new-feature'] as object
  expect(Object.entries(flag).slice(-2)).toEqual([
    ['trackEvents', false],
    ['version', '1.2.0'],
  ])

  fireEvent.click(trackEvents)
  fireEvent.change(screen.getByLabelText('Version'), { target: { value: '' } })
  expect(Object.keys(JSON.parse(preview()).flags['my-new-feature'])).toEqual([
    'variations',
    'targeting',
    'defaultRule',
  ])
})

test('a metadata row adds its key and value to metadata; removing it removes metadata', () => {
  render(<FlagEditor />)
  fireEvent.click(screen.getByRole('button', { name: 'Add metadata' }))
  fireEvent.change(screen.getByLabelText('Metadata 1 key'), {
    target: { value: 'owner' },
  })
  fireEvent.change(screen.getByLabelText('Metadata 1 value'), {
    target: { value: 'team-a' },
  })
  expect(JSON.parse(preview()).flags['my-new-feature'].metadata).toEqual({
    owner: 'team-a',
  })

  fireEvent.change(screen.getByLabelText('Metadata 1 key'), {
    target: { value: 'description' },
  })
  expect(errorOf(screen.getByLabelText('Metadata 1 key'))).toBe(
    'Use the Description field for description',
  )

  fireEvent.click(screen.getByRole('button', { name: 'Remove metadata 1' }))
  expect(JSON.parse(preview()).flags['my-new-feature']).not.toHaveProperty(
    'metadata',
  )
})

const targeting = () =>
  JSON.parse(preview()).flags['my-new-feature'].targeting as Array<{
    query: string
    percentage?: number
    variation: string
  }>

test('rules can be added, moved and removed, and the preview follows their order', () => {
  render(<FlagEditor />)
  fireEvent.click(screen.getByRole('button', { name: 'Add rule' }))
  const second = screen.getByRole('group', { name: 'Rule 2' })
  expect(
    within(second).getByLabelText<HTMLInputElement>('Rule 2 name').value,
  ).toBe('Rule 2')
  fireEvent.change(
    within(second).getByLabelText('Group 1 condition 1 attribute'),
    { target: { value: 'role' } },
  )
  fireEvent.change(within(second).getByLabelText('Group 1 condition 1 value'), {
    target: { value: 'admin' },
  })
  fireEvent.change(within(second).getByLabelText('Rule 2 Serve'), {
    target: { value: 'off' },
  })
  expect(targeting()).toStrictEqual([
    { query: "group == 'beta'", percentage: 50, variation: 'on' },
    { query: "role == 'admin'", variation: 'off' },
  ])

  const up = (n: number) =>
    screen.getByRole<HTMLButtonElement>('button', { name: `Move rule ${n} up` })
  const down = (n: number) =>
    screen.getByRole<HTMLButtonElement>('button', {
      name: `Move rule ${n} down`,
    })
  expect(up(1).disabled).toBe(true)
  expect(down(2).disabled).toBe(true)
  fireEvent.click(up(2))
  expect(targeting().map((rule) => rule.query)).toEqual([
    "role == 'admin'",
    "group == 'beta'",
  ])
  // Focus follows the moved rule. It reached the top, where "up" is disabled, so "down" has it.
  expect(document.activeElement).toBe(down(1))

  fireEvent.click(screen.getByRole('button', { name: 'Remove rule 1' }))
  expect(targeting().map((rule) => rule.query)).toEqual(["group == 'beta'"])
  fireEvent.click(screen.getByRole('button', { name: 'Remove rule 1' }))
  expect(JSON.parse(preview()).flags['my-new-feature']).not.toHaveProperty(
    'targeting',
  )
})

const group = (label: string) => screen.getByRole('group', { name: label })
const click = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }))
const type = (input: HTMLElement, value: string) =>
  fireEvent.change(input, { target: { value } })

test('a nested group with conditions shows in the preview, and removing it restores the previous output', () => {
  render(<FlagEditor />)
  const before = preview()

  click('Add group to Group 1')
  type(screen.getByLabelText('Group 1.1 combinator'), 'or')
  type(screen.getByLabelText('Group 1.1 condition 1 attribute'), 'role')
  type(screen.getByLabelText('Group 1.1 condition 1 value'), 'admin')

  click('Add group to Group 1.1')
  click('Add condition to Group 1.1.1')
  type(screen.getByLabelText('Group 1.1.1 condition 1 attribute'), 'group')
  type(screen.getByLabelText('Group 1.1.1 condition 1 value'), 'beta')
  type(screen.getByLabelText('Group 1.1.1 condition 2 attribute'), 'email')
  type(screen.getByLabelText('Group 1.1.1 condition 2 operator'), 'ew')
  type(screen.getByLabelText('Group 1.1.1 condition 2 value'), '@acme.com')
  expect(targeting()[0].query).toBe(
    "group == 'beta' and (role == 'admin' or (group == 'beta' and email ew '@acme.com'))",
  )

  click('Remove Group 1.1')
  expect(screen.queryByRole('group', { name: 'Group 1.1' })).toBeNull()
  expect(preview()).toBe(before)
})

test('removing a nested group renumbers the groups after it and keeps their conditions', () => {
  render(<FlagEditor />)
  click('Add group to Group 1')
  click('Add group to Group 1')
  type(screen.getByLabelText('Group 1.2 condition 1 attribute'), 'role')
  type(screen.getByLabelText('Group 1.2 condition 1 value'), 'admin')

  click('Remove Group 1.1')
  expect(screen.queryByRole('group', { name: 'Group 1.2' })).toBeNull()
  expect(
    within(group('Group 1.1')).getByLabelText<HTMLInputElement>(
      'Group 1.1 condition 1 attribute',
    ).value,
  ).toBe('role')
  expect(targeting()[0].query).toBe("group == 'beta' and (role == 'admin')")
})

test("a condition's value input follows its operator: a list for in, none for pr", () => {
  render(<FlagEditor />)
  const rule = screen.getByRole('group', { name: 'Rule 1' })
  const operator = within(rule).getByLabelText('Group 1 condition 1 operator')

  fireEvent.change(operator, { target: { value: 'in' } })
  fireEvent.change(
    within(rule).getByLabelText('Group 1 condition 1 values, comma-separated'),
    { target: { value: 'beta, alpha' } },
  )
  expect(targeting()[0].query).toBe("group in ['beta', 'alpha']")

  fireEvent.change(operator, { target: { value: 'pr' } })
  expect(within(rule).queryByLabelText(/value/i)).toBeNull()
  expect(targeting()[0].query).toBe('group pr')
})

test('changing the type clears values that no longer fit, and the preview prints the new type', () => {
  render(<FlagEditor />)
  type(screen.getByRole('combobox', { name: 'Type' }), 'number')
  const on = screen.getByLabelText<HTMLInputElement>('Variation 1 value')
  expect(on.value).toBe('')
  expect(errorOf(on)).toBe('Enter a number')

  type(on, '1')
  type(screen.getByLabelText('Variation 2 value'), '0')
  expect(JSON.parse(preview()).flags['my-new-feature'].variations).toEqual({
    on: 1,
    off: 0,
  })
})

test('the json type edits each value in a textarea, checks it, and prints it parsed', () => {
  render(<FlagEditor />)
  type(screen.getByRole('combobox', { name: 'Type' }), 'json')
  const on = screen.getByLabelText<HTMLTextAreaElement>('Variation 1 value')
  expect(on.tagName).toBe('TEXTAREA')
  // true and false are JSON too, so switching keeps them.
  expect(on.value).toBe('true')

  type(on, '{"color": "red"}')
  expect(JSON.parse(preview()).flags['my-new-feature'].variations).toEqual({
    on: { color: 'red' },
    off: false,
  })
  type(on, '{color}')
  expect(errorOf(on)).toBe('Enter valid JSON')

  type(on, '{"color": "red"}')
  type(screen.getByRole('combobox', { name: 'Type' }), 'boolean')
  expect(
    screen.getByLabelText<HTMLSelectElement>('Variation 1 value').value,
  ).toBe('')
})

const status = () => screen.getByRole('status').textContent
const invalidControls = () =>
  Array.from(document.querySelectorAll('[aria-invalid="true"]'))
const errorOf = (control: Element) =>
  document.getElementById(control.getAttribute('aria-describedby') ?? '')
    ?.textContent

test('a rule switched to a percentage rollout starts split evenly and prints weights in place of variation', () => {
  render(<FlagEditor />)
  type(screen.getByLabelText('Rule 1 Serve mode'), 'percentage')
  expect(targeting()).toStrictEqual([
    { query: "group == 'beta'", percentage: { on: 50, off: 50 } },
  ])

  type(screen.getByLabelText('Rule 1 Weight for on'), '30')
  // The total shows inside the Weights fieldset. Its legend is read as text, as getByLabelText
  // does: jsdom's name computation drops the space at the end of the sr-only prefix.
  const total = screen.getByText('Weights must add up to 100 (now 80)')
  expect(total.closest('fieldset')?.querySelector('legend')?.textContent).toBe(
    'Rule 1 Weights',
  )
  expect(status()).toBe(paused('1 problem'))
  type(screen.getByLabelText('Rule 1 Weight for off'), '70')
  expect(targeting()).toStrictEqual([
    { query: "group == 'beta'", percentage: { on: 30, off: 70 } },
  ])

  // Back to one variation: the author picks it again.
  type(screen.getByLabelText('Rule 1 Serve mode'), 'variation')
  expect(errorOf(screen.getByLabelText('Rule 1 Serve'))).toBe(
    'Choose one of the variations',
  )
})

test('the default rule can serve a progressive rollout, and its end date must come after the initial date', () => {
  render(<FlagEditor />)
  const defaultRule = screen.getByRole('group', { name: 'Default rule' })
  type(within(defaultRule).getByLabelText('Serve mode'), 'progressive')
  type(within(defaultRule).getByLabelText('Initial variation'), 'off')
  type(within(defaultRule).getByLabelText('Initial date'), '2026-01-01T09:00')
  type(within(defaultRule).getByLabelText('End variation'), 'on')
  const end = within(defaultRule).getByLabelText('End date')
  type(end, '2025-12-31T09:00')
  expect(errorOf(end)).toBe('Pick an end date after the initial date')

  type(end, '2026-01-08T09:00')
  expect(JSON.parse(preview()).flags['my-new-feature'].defaultRule).toEqual({
    progressiveRollout: {
      initial: {
        variation: 'off',
        percentage: 0,
        date: new Date(2026, 0, 1, 9, 0).toISOString(),
      },
      end: {
        variation: 'on',
        percentage: 100,
        date: new Date(2026, 0, 8, 9, 0).toISOString(),
      },
    },
  })
})

test('a new progressive rollout shows every problem the header counts, the blank dates included', () => {
  render(<FlagEditor />)
  const defaultRule = screen.getByRole('group', { name: 'Default rule' })
  type(within(defaultRule).getByLabelText('Serve mode'), 'progressive')

  expect(status()).toBe(paused('4 problems'))
  expect(errorOf(within(defaultRule).getByLabelText('Initial date'))).toBe(
    'Enter a date',
  )
  expect(errorOf(within(defaultRule).getByLabelText('End date'))).toBe(
    'Enter a date',
  )
})

test('a pristine form shows no errors and counts no problems', () => {
  render(<FlagEditor />)
  expect(status()).toBe('No problems')
  expect(invalidControls()).toHaveLength(0)
  expect(screen.queryByRole('button', { name: 'Show problems' })).toBeNull()
})

const paused = (problems: string) =>
  `${problems}: preview shows the last valid flag`

test('a touched field shows its error, linked to it, and the count follows', () => {
  render(<FlagEditor />)
  const key = screen.getByLabelText('Flag key')

  type(key, '')
  expect(key.getAttribute('aria-invalid')).toBe('true')
  expect(errorOf(key)).toBe('Enter a flag key')
  expect(status()).toBe(paused('1 problem'))

  type(key, 'my-flag')
  expect(key.hasAttribute('aria-invalid')).toBe(false)
  expect(status()).toBe('No problems')
})

test('while the form is invalid the preview holds the last valid flag and says so; a fix updates it', () => {
  render(<FlagEditor />)
  const key = screen.getByLabelText('Flag key')

  type(key, 'my-flag')
  const lastValid = preview()
  expect(JSON.parse(lastValid).flags).toHaveProperty('my-flag')

  type(key, '')
  expect(preview()).toBe(lastValid)
  expect(status()).toBe(paused('1 problem'))

  click('Add condition to Group 1')
  expect(preview()).toBe(lastValid)
  expect(status()).toBe(paused('3 problems'))

  click('Remove Group 1 condition 2')
  type(key, 'other-flag')
  expect(status()).toBe('No problems')
  expect(Object.keys(JSON.parse(preview()).flags)).toEqual(['other-flag'])
})

test('untouched problems are counted but hidden until submit, which shows each one and focuses the first', () => {
  render(<FlagEditor />)
  click('Add condition to Group 1')
  expect(status()).toBe(paused('2 problems'))
  expect(invalidControls()).toHaveLength(0)

  click('Show problems')
  const attribute = screen.getByLabelText('Group 1 condition 2 attribute')
  const value = screen.getByLabelText('Group 1 condition 2 value')
  expect(invalidControls()).toEqual([attribute, value])
  expect(errorOf(attribute)).toBe('Enter an attribute')
  expect(errorOf(value)).toBe('Enter a value')
  expect(document.activeElement).toBe(attribute)

  click('Remove Group 1 condition 2')
  expect(status()).toBe('No problems')
})

// TanStack clears a field's errors when its component unmounts, and React remounts fields when a
// row slides into a removed row's index, and (StrictMode, dev) right after every mount. The count
// and the messages must still describe the form as it is.
test('errors survive fields remounting: a new nested group, and a row taking a removed row index', () => {
  render(
    <StrictMode>
      <FlagEditor />
    </StrictMode>,
  )
  click('Add group to Group 1')
  expect(status()).toBe(paused('2 problems'))
  click('Show problems')
  expect(
    errorOf(screen.getByLabelText('Group 1.1 condition 1 attribute')),
  ).toBe('Enter an attribute')

  click('Add condition to Group 1')
  expect(status()).toBe(paused('4 problems'))
  click('Remove Group 1 condition 1')
  expect(status()).toBe(paused('4 problems'))
  click('Show problems')
  expect(invalidControls()).toHaveLength(4)
})
