// Every condition operator, in one place. The schema's operator enum and value rule, the query
// builder and the operator select all read this table, so a new operator is one new row.
// `input` says what the operator compares against: one value, a comma-separated list, or nothing.
export const OPERATORS = {
  '==': { label: 'equals', input: 'value' },
  '!=': { label: 'does not equal', input: 'value' },
  '<': { label: 'less than', input: 'value' },
  '>': { label: 'greater than', input: 'value' },
  '<=': { label: 'less than or equal to', input: 'value' },
  '>=': { label: 'greater than or equal to', input: 'value' },
  co: { label: 'contains', input: 'value' },
  sw: { label: 'starts with', input: 'value' },
  ew: { label: 'ends with', input: 'value' },
  in: { label: 'in list', input: 'list' },
  pr: { label: 'is present', input: 'none' },
  not: { label: 'not', input: 'value' },
} as const satisfies Record<
  string,
  { label: string; input: 'value' | 'list' | 'none' }
>

export type Operator = keyof typeof OPERATORS

// A list input's items: split on commas, trimmed, blanks dropped. The schema's "needs a value"
// check and the query builder both read a list through this, so they never disagree.
export const listItems = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '')
