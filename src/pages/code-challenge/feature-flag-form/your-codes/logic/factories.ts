import type { Flag, Metadata, Rule, Variation } from '../schema/flag'
import type { Condition, Group } from '../schema/group'
import type { Operator } from '../schema/operators'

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
    defaultVariation: 'off',
    rules: [
      {
        ...newRule(1),
        variation: 'on',
        percentage: '50',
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
    variation: '',
    percentage: '',
    group: newGroup(),
  }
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
