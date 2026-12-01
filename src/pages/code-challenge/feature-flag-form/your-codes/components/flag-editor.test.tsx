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

test('the preview shows the sample flag on first render', () => {
  render(<FlagEditor />)
  expect(preview()).toBe(`{
  "flags": {
    "my-new-feature": {
      "variations": {
        "on": true,
        "off": false
      },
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
