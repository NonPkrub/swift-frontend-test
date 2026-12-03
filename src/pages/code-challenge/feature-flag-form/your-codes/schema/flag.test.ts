import { expect, test } from 'vitest'
import {
  newCondition,
  newGroup,
  newMetadata,
  newVariation,
  sampleFlag,
} from '../logic/factories'
import { flagSchema } from './flag'
import type { Rule } from './flag'
import type { Condition } from './group'

// Each case asserts where the error lands, because that path is the field it shows under.
const errorPaths = (input: unknown) =>
  flagSchema.safeParse(input).error?.issues.map((issue) => issue.path)

test('the sample flag is valid', () => {
  expect(flagSchema.safeParse(sampleFlag()).success).toBe(true)
})

test('the key is required and not blank; any other characters pass, as in GoFeatureFlag', () => {
  for (const key of [
    'My Flag',
    'My-Flag',
    'checkout/new-flow',
    'team.a/beta_2',
  ]) {
    expect(errorPaths({ ...sampleFlag(), key })).toBeUndefined()
  }
  for (const key of ['', '   ']) {
    expect(
      flagSchema.safeParse({ ...sampleFlag(), key }).error?.issues,
    ).toEqual([
      expect.objectContaining({ path: ['key'], message: 'Enter a flag key' }),
    ])
  }
})

test('the parsed flag keeps trackEvents and version, typed', () => {
  const parsed = flagSchema.safeParse({
    ...sampleFlag(),
    trackEvents: false,
    version: '1.2.0',
  })
  expect(parsed.data).toMatchObject({ trackEvents: false, version: '1.2.0' })
  expect(errorPaths({ ...sampleFlag(), trackEvents: 'no' })).toEqual([
    ['trackEvents'],
  ])
  expect(errorPaths({ ...sampleFlag(), version: 2 })).toEqual([['version']])
})

test('metadata keys are required, unique, and not "description"', () => {
  const withMetadata = (...keys: Array<string>) => ({
    ...sampleFlag(),
    metadata: keys.map((key) => newMetadata(key, 'x')),
  })
  expect(errorPaths(withMetadata('owner', 'team'))).toBeUndefined()
  expect(errorPaths(withMetadata('owner', ' '))).toEqual([
    ['metadata', 1, 'key'],
  ])
  // Every copy of a repeated key gets the error, as with variation names.
  expect(errorPaths(withMetadata('owner', 'team', 'owner'))).toEqual([
    ['metadata', 0, 'key'],
    ['metadata', 2, 'key'],
  ])
  // The Description field writes metadata.description.
  expect(errorPaths(withMetadata('description'))).toEqual([
    ['metadata', 0, 'key'],
  ])
})

test('a flag needs at least two variations', () => {
  const flag = sampleFlag()
  // Dropping `on` also leaves the sample's rule serving a variation that no longer exists.
  expect(errorPaths({ ...flag, variations: flag.variations.slice(1) })).toEqual(
    [['variations'], ['rules', 0, 'variation']],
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
  ).toEqual([
    ['variations', 0, 'name'],
    ['variations', 1, 'name'],
  ])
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

test('a json flag needs each value to parse as JSON', () => {
  const flag = sampleFlag()
  const [on, off] = flag.variations
  const json = (first: string, second: string) =>
    flagSchema.safeParse({
      ...flag,
      type: 'json',
      variations: [
        { ...on, value: first },
        { ...off, value: second },
      ],
    }).error?.issues
  expect(json('{"color": "red"}', '[1, 2]')).toBeUndefined()
  expect(json('"text"', 'null')).toBeUndefined()
  expect(json('{color: red}', '')).toEqual([
    expect.objectContaining({
      path: ['variations', 0, 'value'],
      message: 'Enter valid JSON',
    }),
    expect.objectContaining({
      path: ['variations', 1, 'value'],
      message: 'Enter valid JSON',
    }),
  ])
})

const withRule = (changes: Partial<Rule>) => {
  const flag = sampleFlag()
  return { ...flag, rules: [{ ...flag.rules[0], ...changes }] }
}
const withCondition = (changes: Partial<Condition>) =>
  withRule({
    group: newGroup([{ ...newCondition('group', '==', 'beta'), ...changes }]),
  })
const conditionPath = (field: string) => [
  'rules',
  0,
  'group',
  'members',
  0,
  field,
]

test('a rule must serve an existing variation', () => {
  expect(errorPaths(withRule({ variation: 'missing' }))).toEqual([
    ['rules', 0, 'variation'],
  ])
  expect(errorPaths(withRule({ variation: '' }))).toEqual([
    ['rules', 0, 'variation'],
  ])
})

test('a rollout percentage is empty or a whole number from 0 to 100', () => {
  expect(errorPaths(withRule({ percentage: '101' }))).toEqual([
    ['rules', 0, 'percentage'],
  ])
  expect(errorPaths(withRule({ percentage: '2.5' }))).toEqual([
    ['rules', 0, 'percentage'],
  ])
  expect(errorPaths(withRule({ percentage: '-1' }))).toEqual([
    ['rules', 0, 'percentage'],
  ])
  expect(errorPaths(withRule({ percentage: '' }))).toBeUndefined()
  expect(errorPaths(withRule({ percentage: '0' }))).toBeUndefined()
  expect(errorPaths(withRule({ percentage: '100' }))).toBeUndefined()
})

test('a condition needs an attribute, and a value unless its operator is pr', () => {
  expect(errorPaths(withCondition({ attribute: '' }))).toEqual([
    conditionPath('attribute'),
  ])
  expect(errorPaths(withCondition({ value: '' }))).toEqual([
    conditionPath('value'),
  ])
  expect(errorPaths(withCondition({ operator: 'in', value: ' ' }))).toEqual([
    conditionPath('value'),
  ])
  // Only commas and spaces is still no item; the query would read `group in []`.
  expect(errorPaths(withCondition({ operator: 'in', value: ' , ,' }))).toEqual([
    conditionPath('value'),
  ])
  expect(
    errorPaths(withCondition({ operator: 'pr', value: '' })),
  ).toBeUndefined()
})

test("a rule's root group cannot be empty", () => {
  expect(errorPaths(withRule({ group: newGroup([]) }))).toEqual([
    ['rules', 0, 'group', 'members'],
  ])
})

test('a group at any depth cannot be empty, and each error lands at its nested path', () => {
  // group == 'beta' and (role == 'admin' or (email ew <blank> and (<empty>)))
  const deepest = newGroup([])
  const third = newGroup([newCondition('email', 'ew', ''), deepest])
  const tree = newGroup([
    newCondition('group', '==', 'beta'),
    newGroup([newCondition('role', '==', 'admin'), third]),
  ])
  const thirdPath = ['rules', 0, 'group', 'members', 1, 'members', 1]
  expect(errorPaths(withRule({ group: tree }))).toEqual([
    [...thirdPath, 'members', 0, 'value'],
    [...thirdPath, 'members', 1, 'members'],
  ])

  third.members[0] = newCondition('email', 'ew', '@acme.com')
  deepest.members.push(newCondition('targetingKey', 'pr'))
  expect(errorPaths(withRule({ group: tree }))).toBeUndefined()
})

test('the default rule must name an existing variation', () => {
  expect(errorPaths({ ...sampleFlag(), defaultVariation: 'missing' })).toEqual([
    ['defaultVariation'],
  ])
  expect(errorPaths({ ...sampleFlag(), defaultVariation: '' })).toEqual([
    ['defaultVariation'],
  ])
})
