import { expect, test } from 'vitest'
import { sampleFlag } from './factories'
import { toOutput } from './to-output'

test('the sample flag: typed variations and the default rule, nothing else', () => {
  expect(toOutput(sampleFlag())).toStrictEqual({
    flags: {
      'my-new-feature': {
        variations: { on: true, off: false },
        defaultRule: { variation: 'off' },
      },
    },
  })
})

test('a description adds metadata and a disabled flag adds disable: true', () => {
  const output = toOutput({
    ...sampleFlag(),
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

test('a blank description is left out', () => {
  const output = toOutput({ ...sampleFlag(), description: '   ' })
  expect(output.flags['my-new-feature']).not.toHaveProperty('metadata')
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
