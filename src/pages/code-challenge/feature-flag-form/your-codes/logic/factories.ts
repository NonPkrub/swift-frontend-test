import type { Flag, Variation } from '../schema/flag'
import type { Condition, Group } from '../schema/group'

// The brief's sample flag: the editor opens with it, so the preview starts as expected.json.
export function sampleFlag(): Flag {
  return {
    key: 'my-new-feature',
    description: '',
    enabled: true,
    type: 'boolean',
    variations: [newVariation('on', 'true'), newVariation('off', 'false')],
    defaultVariation: 'off',
  }
}

// Ids are made once, at creation, so React keys survive add/remove/reorder.
export function newVariation(name = '', value = ''): Variation {
  return { id: crypto.randomUUID(), name, value }
}

export function newCondition(): Condition {
  return {
    kind: 'condition',
    id: crypto.randomUUID(),
    attribute: '',
    value: '',
  }
}

export function newGroup(members: Group['members'] = [newCondition()]): Group {
  return { kind: 'group', id: crypto.randomUUID(), combinator: 'and', members }
}
