import type { Flag, Metadata, Rule, Variation } from '../schema/flag'
import type { Condition, Group } from '../schema/group'
import type { Operator } from '../schema/operators'
import type { RuleServe, ServeKind } from '../schema/serve'

// The brief's sample flag: the editor opens with it, so the preview starts as expected.json.
export function sampleFlag(): Flag {
  return {
    key: 'my-new-feature',
    description: '',
    metadata: [],
    enabled: true,
    trackEvents: true,
    version: '',
    type: 'boolean',
    variations: [newVariation('on', 'true'), newVariation('off', 'false')],
    defaultRule: { kind: 'variation', variation: 'off' },
    rules: [
      {
        ...newRule(1),
        serve: { kind: 'variation', variation: 'on', percentage: '50' },
        group: newGroup([newCondition('group', '==', 'beta')]),
      },
    ],
  }
}

// Ids are made once, at creation, so React keys survive add/remove/reorder.
export function newVariation(name = '', value = ''): Variation {
  return { id: crypto.randomUUID(), name, value }
}

export function newMetadata(key = '', value = ''): Metadata {
  return { id: crypto.randomUUID(), key, value }
}

// The author picks the served variation, so a new rule serves none until then.
export function newRule(n: number): Rule {
  return {
    id: crypto.randomUUID(),
    name: `Rule ${n}`,
    serve: newServe('variation', []),
    group: newGroup(),
  }
}

// What a rule or the default serves right after its mode is picked. The author chooses a
// variation again. A percentage rollout starts split evenly, the first variations taking the
// remainder, so it adds up to 100 at once. A progressive rollout goes from 0% to 100%, and the
// author picks its variations and dates. This is a rule's shape: the default rule's variation
// has no percentage, and Zod drops that key when it parses the default.
export function newServe(
  kind: ServeKind,
  variations: Array<{ id: string }>,
): RuleServe {
  if (kind === 'variation') return { kind, variation: '', percentage: '' }
  if (kind === 'percentage') {
    const { length } = variations
    const weights = variations.map(({ id }, i) => [
      id,
      String(Math.floor(100 / length) + (i < 100 % length ? 1 : 0)),
    ])
    return { kind, weights: Object.fromEntries(weights) }
  }
  const step = (percentage: string) => ({ variation: '', percentage, date: '' })
  return { kind, initial: step('0'), end: step('100') }
}

export function newCondition(
  attribute = '',
  operator: Operator = '==',
  value = '',
): Condition {
  return {
    kind: 'condition',
    id: crypto.randomUUID(),
    attribute,
    operator,
    value,
  }
}

export function newGroup(members: Group['members'] = [newCondition()]): Group {
  return { kind: 'group', id: crypto.randomUUID(), combinator: 'and', members }
}
