import { expect, test } from 'vitest'
import { newVariation, sampleFlag } from '../logic/factories'
import { flagSchema } from './flag'

// Each case asserts where the error lands, because that path is the field it shows under.
const errorPaths = (input: unknown) =>
  flagSchema.safeParse(input).error?.issues.map((issue) => issue.path)

test('the sample flag is valid', () => {
  expect(flagSchema.safeParse(sampleFlag()).success).toBe(true)
})

test('the key must be lowercase letters, digits and hyphens, and is required', () => {
  expect(errorPaths({ ...sampleFlag(), key: 'My Feature' })).toEqual([['key']])
  expect(errorPaths({ ...sampleFlag(), key: '' })).toEqual([['key']])
  expect(errorPaths({ ...sampleFlag(), key: 'beta-2' })).toBeUndefined()
})

test('a flag needs at least two variations', () => {
  const flag = sampleFlag()
  expect(errorPaths({ ...flag, variations: flag.variations.slice(1) })).toEqual(
    [['variations']],
  )
})

test('variation names are required and unique', () => {
  const flag = sampleFlag()
  const [on] = flag.variations
  expect(
    errorPaths({
      ...flag,
      variations: [on, { ...on, id: 'x' }, ...flag.variations.slice(1)],
    }),
  ).toEqual([['variations', 1, 'name']])
  expect(
    errorPaths({
      ...flag,
      defaultVariation: 'on',
      variations: [on, newVariation('', 'false')],
    }),
  ).toEqual([['variations', 1, 'name']])
})

test('each variation value must fit the flag type', () => {
  const flag = sampleFlag()
  const [on, off] = flag.variations
  expect(
    errorPaths({ ...flag, variations: [{ ...on, value: 'yes' }, off] }),
  ).toEqual([['variations', 0, 'value']])
  expect(
    errorPaths({
      ...flag,
      type: 'number',
      variations: [
        { ...on, value: '10' },
        { ...off, value: 'abc' },
      ],
    }),
  ).toEqual([['variations', 1, 'value']])
  expect(
    errorPaths({
      ...flag,
      type: 'number',
      variations: [
        { ...on, value: '' },
        { ...off, value: '-2.5' },
      ],
    }),
  ).toEqual([['variations', 0, 'value']])
  expect(
    errorPaths({
      ...flag,
      type: 'string',
      variations: [
        { ...on, value: 'anything' },
        { ...off, value: '' },
      ],
    }),
  ).toBeUndefined()
})

test('the default rule must name an existing variation', () => {
  expect(errorPaths({ ...sampleFlag(), defaultVariation: 'missing' })).toEqual([
    ['defaultVariation'],
  ])
  expect(errorPaths({ ...sampleFlag(), defaultVariation: '' })).toEqual([
    ['defaultVariation'],
  ])
})
