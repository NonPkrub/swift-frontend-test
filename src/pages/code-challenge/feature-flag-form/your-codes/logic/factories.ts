import type { Condition, Group } from '../schema/group'

// Ids are made once, at creation, so React keys survive add/remove/reorder.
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
