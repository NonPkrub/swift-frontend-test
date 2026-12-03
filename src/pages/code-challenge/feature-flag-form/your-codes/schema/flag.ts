import { z } from 'zod'
import { groupSchema } from './group'

// Exported so a variation-name field can show this one untouched: it comes from editing
// the other copy, so the copy you did not touch must show it too.
export const DUPLICATE_NAME = 'Variation names must be unique'

export const flagTypes = ['boolean', 'string', 'number'] as const
export type FlagType = (typeof flagTypes)[number]

// The form edits every variation value as text; this says whether that text fits the type.
export function valueFitsType(type: FlagType, value: string) {
  if (type === 'boolean') return value === 'true' || value === 'false'
  // Number('') is 0, so a blank value is ruled out first.
  if (type === 'number')
    return value.trim() !== '' && Number.isFinite(Number(value))
  return true
}

const variationSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Enter a name'),
  value: z.string(),
})

const ruleSchema = z.object({
  id: z.string(),
  name: z.string(),
  variation: z.string(),
  // Kept as text like variation values; empty means no rollout percentage.
  percentage: z
    .string()
    .refine(
      (value) => value === '' || (/^\d+$/.test(value) && Number(value) <= 100),
      'Enter a whole number from 0 to 100',
    ),
  group: groupSchema,
})

export const flagSchema = z
  .object({
    key: z
      .string()
      .regex(
        /^[a-z0-9._/-]+$/,
        'Enter a key using lowercase letters, digits, hyphens, underscores, dots or slashes',
      ),
    description: z.string(),
    enabled: z.boolean(),
    trackEvents: z.boolean(),
    version: z.string(),
    type: z.enum(flagTypes),
    variations: z.array(variationSchema).min(2, 'Add at least two variations'),
    defaultVariation: z.string(),
    rules: z.array(ruleSchema),
  })
  // Rules that compare fields with each other. Each issue names the exact path of the field
  // it belongs to, so the form shows it under that field.
  .superRefine((flag, ctx) => {
    const names = flag.variations.map((variation) => variation.name)
    flag.variations.forEach((variation, i) => {
      // Every copy gets the error, so it shows under whichever one was just typed.
      if (
        variation.name !== '' &&
        names.indexOf(variation.name) !== names.lastIndexOf(variation.name)
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['variations', i, 'name'],
          message: DUPLICATE_NAME,
        })
      }
      if (!valueFitsType(flag.type, variation.value)) {
        ctx.addIssue({
          code: 'custom',
          path: ['variations', i, 'value'],
          message:
            flag.type === 'boolean' ? 'Choose true or false' : 'Enter a number',
        })
      }
    })
    flag.rules.forEach((rule, i) => {
      if (!names.includes(rule.variation)) {
        ctx.addIssue({
          code: 'custom',
          path: ['rules', i, 'variation'],
          message: 'Choose one of the variations',
        })
      }
    })
    if (!names.includes(flag.defaultVariation)) {
      ctx.addIssue({
        code: 'custom',
        path: ['defaultVariation'],
        message: 'Choose one of the variations',
      })
    }
  })

export type Flag = z.infer<typeof flagSchema>
export type Variation = Flag['variations'][number]
export type Rule = Flag['rules'][number]
