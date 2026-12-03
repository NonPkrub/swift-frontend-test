import { expect, test } from 'vitest'
import type { Group } from '../schema/group'
import { OPERATORS } from '../schema/operators'
import { newCondition, newGroup } from './factories'
import { buildQuery } from './query'

test('a lone condition in the root group has no parentheses', () => {
  expect(buildQuery(newGroup([newCondition('group', '==', 'beta')]))).toBe(
    "group == 'beta'",
  )
})

test('members are joined by the lowercase combinator', () => {
  const members = [
    newCondition('country', '==', 'TH'),
    newCondition('role', '!=', 'guest'),
  ]
  expect(buildQuery(newGroup(members))).toBe(
    "country == 'TH' and role != 'guest'",
  )
  expect(buildQuery({ ...newGroup(members), combinator: 'or' })).toBe(
    "country == 'TH' or role != 'guest'",
  )
})

test('nested groups are wrapped in parentheses', () => {
  const tree = newGroup([
    newCondition('country', '==', 'TH'),
    {
      ...newGroup([
        newCondition('role', '==', 'admin'),
        newGroup([newCondition('email', 'pr')]),
      ]),
      combinator: 'or',
    },
  ])
  expect(buildQuery(tree)).toBe(
    "country == 'TH' and (role == 'admin' or (email pr))",
  )
})

const or = (members: Group['members']): Group => ({
  ...newGroup(members),
  combinator: 'or',
})

test('three levels deep with mixed combinators, each nested group keeps its own combinator', () => {
  const tree = newGroup([
    newCondition('country', '==', 'TH'),
    or([
      newCondition('role', '==', 'admin'),
      newGroup([
        newCondition('group', '==', 'beta'),
        newCondition('email', 'ew', '@acme.com'),
      ]),
    ]),
  ])
  expect(buildQuery(tree)).toBe(
    "country == 'TH' and (role == 'admin' or (group == 'beta' and email ew '@acme.com'))",
  )
})

test('sibling groups, a group first, and a group holding only a group each get parentheses', () => {
  const tree = or([
    newGroup([newCondition('age', '>=', '18'), newCondition('age', '<', '65')]),
    newGroup([or([newCondition('role', 'in', 'admin, editor')])]),
  ])
  expect(buildQuery(tree)).toBe(
    "(age >= 18 and age < 65) or ((role in ['admin', 'editor']))",
  )
})

const everyOperator = [
  ['role', '==', 'admin', "role == 'admin'"],
  ['role', '!=', 'admin', "role != 'admin'"],
  ['age', '<', '30', 'age < 30'],
  ['age', '>', '30', 'age > 30'],
  ['age', '<=', '30', 'age <= 30'],
  ['age', '>=', '30', 'age >= 30'],
  ['email', 'co', '@swift.com', "email co '@swift.com'"],
  ['email', 'sw', 'admin', "email sw 'admin'"],
  ['email', 'ew', '.th', "email ew '.th'"],
  ['role', 'in', 'admin, editor', "role in ['admin', 'editor']"],
  ['email', 'pr', '', 'email pr'],
  ['role', 'not', 'admin', "role not 'admin'"],
] as const

test('the table has exactly the operators below', () => {
  expect(Object.keys(OPERATORS)).toEqual(everyOperator.map((row) => row[1]))
})

test.each(everyOperator)(
  '%s %s %s -> %s',
  (attribute, operator, value, expected) => {
    expect(
      buildQuery(newGroup([newCondition(attribute, operator, value)])),
    ).toBe(expected)
  },
)

test('numbers and true/false go in bare, everything else single-quoted', () => {
  const query = (value: string) =>
    buildQuery(newGroup([newCondition('x', '==', value)]))
  expect(query('42')).toBe('x == 42')
  expect(query('-2.5')).toBe('x == -2.5')
  expect(query('true')).toBe('x == true')
  expect(query('false')).toBe('x == false')
  expect(query('12abc')).toBe("x == '12abc'")
  expect(query('beta')).toBe("x == 'beta'")
})

test('an in list is split on commas, trimmed, and each item quoted by the same rule', () => {
  const query = (value: string) =>
    buildQuery(newGroup([newCondition('x', 'in', value)]))
  expect(query(' admin , editor, ')).toBe("x in ['admin', 'editor']")
  expect(query('1,2, 3')).toBe('x in [1, 2, 3]')
})

test('pr ignores any value left in the form', () => {
  expect(buildQuery(newGroup([newCondition('email', 'pr', 'stale')]))).toBe(
    'email pr',
  )
})
