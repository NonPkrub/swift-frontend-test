import { z } from 'zod'

// ponytail: operator and the attribute/value rules arrive with their error display in ticket 03.
export const conditionSchema = z.object({
  kind: z.literal('condition'),
  id: z.string(),
  attribute: z.string(),
  value: z.string(),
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
