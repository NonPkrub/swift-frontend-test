import { z } from 'zod'
import { OPERATORS, listItems } from './operators'
import type { Operator } from './operators'

export const conditionSchema = z
  .object({
    kind: z.literal('condition'),
    id: z.string(),
    attribute: z.string().min(1, 'Enter an attribute'),
    // Object.keys is typed string[]; these are exactly the table's keys.
    operator: z.enum(Object.keys(OPERATORS) as [Operator, ...Operator[]]),
    value: z.string(),
  })
  // Every operator except pr compares against something, so it needs a value; a list needs
  // at least one item, so ", ," is as empty as "".
  .superRefine((condition, ctx) => {
    const { input } = OPERATORS[condition.operator]
    const empty =
      input === 'list'
        ? listItems(condition.value).length === 0
        : condition.value.trim() === ''
    if (input !== 'none' && empty) {
      ctx.addIssue({
        code: 'custom',
        path: ['value'],
        message:
          input === 'list' ? 'Enter at least one value' : 'Enter a value',
      })
    }
  })

// Zod 4 recursion: a getter lets the schema reference itself, and z.infer still works.
// The return type is spelled out because the array is wrapped (.min, union); without it
// TypeScript reports a circular reference (TS7023).
export const groupSchema = z.object({
  kind: z.literal('group'),
  id: z.string(),
  combinator: z.enum(['and', 'or']),
  get members(): z.ZodArray<
    z.ZodDiscriminatedUnion<[typeof conditionSchema, typeof groupSchema]>
  > {
    return z
      .array(z.discriminatedUnion('kind', [conditionSchema, groupSchema]))
      .min(1, 'Add a condition or a group')
  },
})

export type Condition = z.infer<typeof conditionSchema>
export type Group = z.infer<typeof groupSchema>
