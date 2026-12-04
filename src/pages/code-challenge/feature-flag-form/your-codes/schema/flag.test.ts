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
    [['variations'], ['rules', 0, 'serve', 'variation']],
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
      defaultRule: { kind: 'variation', variation: 'on' },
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

const serving = (variation: string, percentage = '') =>
  withRule({ serve: { kind: 'variation', variation, percentage } })

test('a rule must serve an existing variation', () => {
  expect(errorPaths(serving('missing'))).toEqual([
    ['rules', 0, 'serve', 'variation'],
  ])
  expect(errorPaths(serving(''))).toEqual([['rules', 0, 'serve', 'variation']])
})

test('a rollout percentage is empty or a whole number from 0 to 100', () => {
  for (const percentage of ['101', '2.5', '-1']) {
    expect(errorPaths(serving('on', percentage))).toEqual([
      ['rules', 0, 'serve', 'percentage'],
    ])
  }
  for (const percentage of ['', '0', '100']) {
    expect(errorPaths(serving('on', percentage))).toBeUndefined()
  }
})

test('a percentage rollout needs whole-number weights that add up to 100, for a rule and for the default', () => {
  const flag = sampleFlag()
  const [on, off] = flag.variations
  const rollout = (weights: Record<string, string>) => ({
    kind: 'percentage' as const,
    weights,
  })
  // Weights are keyed by this flag's variation ids, so the rule goes into this flag.
  const atRule = (weights: Record<string, string>) => ({
    ...flag,
    rules: [{ ...flag.rules[0], serve: rollout(weights) }],
  })
  const weights = ['rules', 0, 'serve', 'weights']

  expect(errorPaths(atRule({ [on.id]: '30', [off.id]: '70' }))).toBeUndefined()
  // Weights are keyed by variation id. A blank or missing weight counts as 0, and a removed
  // variation's weight is ignored.
  expect(
    errorPaths(atRule({ [on.id]: '100', [off.id]: '', removed: 'abc' })),
  ).toBeUndefined()
  expect(errorPaths(atRule({ [on.id]: '100' }))).toBeUndefined()
  expect(errorPaths(atRule({ [on.id]: '2.5', [off.id]: '101' }))).toEqual([
    [...weights, on.id],
    [...weights, off.id],
  ])
  expect(
    flagSchema.safeParse(atRule({ [on.id]: '30', [off.id]: '60' })).error
      ?.issues,
  ).toEqual([
    expect.objectContaining({
      path: weights,
      message: 'Weights must add up to 100 (now 90)',
    }),
  ])
  expect(
    errorPaths({ ...flag, defaultRule: rollout({ [on.id]: '50' }) }),
  ).toEqual([['defaultRule', 'weights']])
})

test('a progressive rollout needs existing variations, 0-100 percentages, dates, and an end after the initial date', () => {
  const step = (variation: string, percentage: string, date: string) => ({
    variation,
    percentage,
    date,
  })
  const progressive = (
    initial: ReturnType<typeof step>,
    end: ReturnType<typeof step>,
  ) => ({ kind: 'progressive' as const, initial, end })
  const serve = ['rules', 0, 'serve']

  expect(
    errorPaths(
      withRule({
        serve: progressive(
          step('off', '0', '2026-01-01T09:00'),
          step('on', '100', '2026-01-08T09:00'),
        ),
      }),
    ),
  ).toBeUndefined()
  expect(
    errorPaths(
      withRule({
        serve: progressive(step('missing', '101', ''), step('', '100', 'soon')),
      }),
    ),
  ).toEqual([
    [...serve, 'initial', 'percentage'],
    [...serve, 'initial', 'date'],
    [...serve, 'end', 'date'],
    [...serve, 'initial', 'variation'],
    [...serve, 'end', 'variation'],
  ])
  expect(
    errorPaths(
      withRule({
        serve: progressive(
          step('off', '0', '2026-01-08T09:00'),
          step('on', '100', '2026-01-01T09:00'),
        ),
      }),
    ),
  ).toEqual([[...serve, 'end', 'date']])
  // The same instant is not after it either.
  expect(
    errorPaths({
      ...sampleFlag(),
      defaultRule: progressive(
        step('off', '0', '2026-01-01T09:00'),
        step('on', '100', '2026-01-01T09:00'),
      ),
    }),
  ).toEqual([['defaultRule', 'end', 'date']])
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
  for (const variation of ['missing', '']) {
    expect(
      errorPaths({
        ...sampleFlag(),
        defaultRule: { kind: 'variation', variation },
      }),
    ).toEqual([['defaultRule', 'variation']])
  }
})

test('an attribute or a variation name of only spaces is blank', () => {
  expect(errorPaths(withCondition({ attribute: '   ' }))).toEqual([
    conditionPath('attribute'),
  ])
  const flag = sampleFlag()
  const variations = [{ ...flag.variations[0], name: '  ' }, flag.variations[1]]
  expect(errorPaths({ ...flag, variations })).toContainEqual([
    'variations',
    0,
    'name',
  ])
})
