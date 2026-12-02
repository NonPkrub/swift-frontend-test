// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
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

// The preview on first load, copied character for character from the brief's expected.json.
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
  const defaultRule = screen.getByRole('group', { name: 'Default rule' })
  const offName = screen.getByLabelText('Variation 2 name')

  fireEvent.change(offName, { target: { value: 'of' } })
  expect(
    within(defaultRule).getByText('Choose one of the variations'),
  ).toBeTruthy()
  expect(preview()).toContain('"of": false')

  fireEvent.change(offName, { target: { value: 'off' } })
  expect(
    within(defaultRule).queryByText('Choose one of the variations'),
  ).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: 'Remove variation 2' }))
  expect(
    within(defaultRule).getByText('Choose one of the variations'),
  ).toBeTruthy()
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
  fireEvent.change(within(second).getByLabelText('Attribute'), {
    target: { value: 'role' },
  })
  fireEvent.change(within(second).getByLabelText('Value'), {
    target: { value: 'admin' },
  })
  fireEvent.change(within(second).getByLabelText(/^Serve/), {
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

  fireEvent.click(screen.getByRole('button', { name: 'Remove rule 1' }))
  expect(targeting().map((rule) => rule.query)).toEqual(["group == 'beta'"])
  fireEvent.click(screen.getByRole('button', { name: 'Remove rule 1' }))
  expect(JSON.parse(preview()).flags['my-new-feature']).not.toHaveProperty(
    'targeting',
  )
})

test("a condition's value input follows its operator: a list for in, none for pr", () => {
  render(<FlagEditor />)
  const rule = screen.getByRole('group', { name: 'Rule 1' })
  const operator = within(rule).getByLabelText('Operator')

  fireEvent.change(operator, { target: { value: 'in' } })
  fireEvent.change(within(rule).getByLabelText('Values, comma-separated'), {
    target: { value: 'beta, alpha' },
  })
  expect(targeting()[0].query).toBe("group in ['beta', 'alpha']")

  fireEvent.change(operator, { target: { value: 'pr' } })
  expect(within(rule).queryByLabelText(/^Value/)).toBeNull()
  expect(targeting()[0].query).toBe('group pr')
})
