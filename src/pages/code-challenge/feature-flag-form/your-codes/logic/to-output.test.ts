import { expect, test } from 'vitest'
import { flagSchema } from '../schema/flag'
import { newCondition, newGroup, newMetadata, sampleFlag } from './factories'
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
    rules: [
      {
        ...flag.rules[0],
        serve: { kind: 'variation', variation: 'on', percentage: '' },
      },
    ],
  })
  expect(output.flags['my-new-feature'].targeting).toStrictEqual([
    { query: "group == 'beta'", variation: 'on' },
  ])
})

test('a percentage rollout prints a weight per variation in place of variation, for a rule and the default', () => {
  const flag = sampleFlag()
  const [on, off] = flag.variations
  const output = toOutput({
    ...flag,
    rules: [
      {
        ...flag.rules[0],
        serve: {
          kind: 'percentage',
          weights: { [on.id]: '30', [off.id]: '70' },
        },
      },
    ],
    // Weights are keyed by variation id; a missing or blank one prints 0.
    defaultRule: { kind: 'percentage', weights: { [off.id]: '100' } },
  })
  expect(output.flags['my-new-feature'].targeting).toStrictEqual([
    { query: "group == 'beta'", percentage: { on: 30, off: 70 } },
  ])
  expect(output.flags['my-new-feature'].defaultRule).toStrictEqual({
    percentage: { on: 0, off: 100 },
  })
})

test('a progressive rollout prints initial and end with ISO dates, for a rule and the default', () => {
  const flag = sampleFlag()
  const progressive = {
    kind: 'progressive' as const,
    initial: { variation: 'off', percentage: '0', date: '2026-01-01T09:00' },
    end: { variation: 'on', percentage: '100', date: '2026-01-08T17:30' },
  }
  // datetime-local holds local wall time; the output is that instant in ISO form.
  const progressiveRollout = {
    initial: {
      variation: 'off',
      percentage: 0,
      date: new Date(2026, 0, 1, 9, 0).toISOString(),
    },
    end: {
      variation: 'on',
      percentage: 100,
      date: new Date(2026, 0, 8, 17, 30).toISOString(),
    },
  }
  const output = toOutput({
    ...flag,
    rules: [{ ...flag.rules[0], serve: progressive }],
    defaultRule: progressive,
  })
  expect(output.flags['my-new-feature'].targeting).toStrictEqual([
    { query: "group == 'beta'", progressiveRollout },
  ])
  expect(output.flags['my-new-feature'].defaultRule).toStrictEqual({
    progressiveRollout,
  })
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
    defaultRule: { kind: 'variation', variation: 'low' },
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
    defaultRule: { kind: 'variation', variation: 'light' },
  })
  expect(strings.flags.theme.variations).toStrictEqual({
    dark: 'true',
    light: '42',
  })
})

test('the query is built from the trimmed attribute and value, as the checks read them', () => {
  const flag = sampleFlag()
  const group = newGroup([newCondition(' role ', '==', ' admin ')])
  const age = newGroup([newCondition('age', '>=', ' 21 ')])
  const parsed = flagSchema.parse({
    ...flag,
    rules: [
      { ...flag.rules[0], group },
      { ...flag.rules[0], id: 'r2', group: age },
    ],
  })
  const targeting = toOutput(parsed).flags['my-new-feature'].targeting
  expect(targeting?.map((rule) => rule.query)).toEqual([
    "role == 'admin'",
    'age >= 21',
  ])
})
