import { expect, test } from 'vitest'
import { newMetadata, sampleFlag } from './factories'
import { toOutput } from './to-output'

// expected.json from the brief (assignment.tsx), typed out by hand.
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

test("the sample flag produces exactly the brief's expected.json, key order included", () => {
  expect(toOutput(sampleFlag())).toStrictEqual(expected)
  expect(JSON.stringify(toOutput(sampleFlag()), null, 2)).toBe(
    JSON.stringify(expected, null, 2),
  )
})

test('a rule without a percentage has no percentage key', () => {
  const flag = sampleFlag()
  const output = toOutput({
    ...flag,
    rules: [{ ...flag.rules[0], percentage: '' }],
  })
  expect(output.flags['my-new-feature'].targeting).toStrictEqual([
    { query: "group == 'beta'", variation: 'on' },
  ])
})

test('no rules: targeting is left out', () => {
  const output = toOutput({ ...sampleFlag(), rules: [] })
  expect(output.flags['my-new-feature']).toStrictEqual({
    variations: { on: true, off: false },
    defaultRule: { variation: 'off' },
  })
})

test('a description adds metadata and a disabled flag adds disable: true', () => {
  const output = toOutput({
    ...sampleFlag(),
    rules: [],
    description: 'New checkout page',
    enabled: false,
  })
  expect(output.flags['my-new-feature']).toStrictEqual({
    variations: { on: true, off: false },
    defaultRule: { variation: 'off' },
    metadata: { description: 'New checkout page' },
    disable: true,
  })
})
test('trackEvents: false and a trimmed version come last, only when set', () => {
  const output = toOutput({
    ...sampleFlag(),
    rules: [],
    enabled: false,
    trackEvents: false,
    version: ' 1.2.0 ',
  })
  expect(JSON.stringify(output.flags['my-new-feature'])).toBe(
    JSON.stringify({
      variations: { on: true, off: false },
      defaultRule: { variation: 'off' },
      disable: true,
      trackEvents: false,
      version: '1.2.0',
    }),
  )
  const defaults = toOutput({ ...sampleFlag(), version: '  ' })
  expect(defaults.flags['my-new-feature']).not.toHaveProperty('trackEvents')
  expect(defaults.flags['my-new-feature']).not.toHaveProperty('version')
})

test('metadata rows join the description in metadata, in row order', () => {
  const metadata = [newMetadata('owner', 'team-a'), newMetadata('jira', '')]
  const withBoth = toOutput({ ...sampleFlag(), description: 'Beta', metadata })
  expect(JSON.stringify(withBoth.flags['my-new-feature'].metadata)).toBe(
    JSON.stringify({ description: 'Beta', owner: 'team-a', jira: '' }),
  )
  const rowsOnly = toOutput({ ...sampleFlag(), metadata })
  expect(rowsOnly.flags['my-new-feature'].metadata).toStrictEqual({
    owner: 'team-a',
    jira: '',
  })
})

test('a blank description is left out', () => {
  const output = toOutput({ ...sampleFlag(), description: '   ' })
  expect(output.flags['my-new-feature']).not.toHaveProperty('metadata')
})

test('json variation values come out parsed', () => {
  const flag = sampleFlag()
  const [first, second] = flag.variations
  const output = toOutput({
    ...flag,
    type: 'json',
    variations: [
      { ...first, value: '{ "color": "red", "sizes": [1, 2] }' },
      { ...second, value: 'null' },
    ],
  })
  expect(output.flags['my-new-feature'].variations).toStrictEqual({
    on: { color: 'red', sizes: [1, 2] },
    off: null,
  })
})

test('number and string variation values come out as real numbers and strings', () => {
  const flag = sampleFlag()
  const [first, second] = flag.variations
  const numbers = toOutput({
    ...flag,
    key: 'limit',
    type: 'number',
    variations: [
      { ...first, name: 'low', value: '10' },
      { ...second, name: 'high', value: '-2.5' },
    ],
    defaultVariation: 'low',
  })
  expect(numbers.flags.limit.variations).toStrictEqual({ low: 10, high: -2.5 })

  const strings = toOutput({
    ...flag,
    key: 'theme',
    type: 'string',
    variations: [
      { ...first, name: 'dark', value: 'true' },
      { ...second, name: 'light', value: '42' },
    ],
    defaultVariation: 'light',
  })
  expect(strings.flags.theme.variations).toStrictEqual({
    dark: 'true',
    light: '42',
  })
})
