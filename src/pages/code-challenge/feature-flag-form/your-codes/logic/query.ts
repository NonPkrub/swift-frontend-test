import { OPERATORS } from '../schema/operators'
import type { Condition, Group } from '../schema/group'

// A rule's root group -> its query string. Only nested groups get parentheses, so a root group
// holding one condition reads exactly `group == 'beta'`.
export function buildQuery(group: Group): string {
  return group.members
    .map((member) =>
      member.kind === 'group'
        ? `(${buildQuery(member)})`
        : conditionQuery(member),
    )
    .join(` ${group.combinator} `)
}

// The operator's row in OPERATORS says what follows it: one value, a list, or nothing.
function conditionQuery({ attribute, operator, value }: Condition) {
  const { input } = OPERATORS[operator]
  if (input === 'none') return `${attribute} ${operator}`
  if (input === 'list') {
    const items = value
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item !== '')
    return `${attribute} ${operator} [${items.map(literal).join(', ')}]`
  }
  return `${attribute} ${operator} ${literal(value)}`
}

// Numbers and true/false go in bare, anything else in single quotes (ADR 0002).
// ponytail: a quote inside a value is not escaped; add escaping when a value needs one.
function literal(value: string) {
  if (value === 'true' || value === 'false') return value
  if (/^-?\d+(\.\d+)?$/.test(value)) return value
  return `'${value}'`
}
