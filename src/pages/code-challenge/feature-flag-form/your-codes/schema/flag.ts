import { z } from 'zod'
import { groupSchema } from './group'

// Exported so a variation-name field can show this one untouched: it comes from editing
// the other copy, so the copy you did not touch must show it too.
export const DUPLICATE_NAME = 'Variation names must be unique'

export const flagTypes = ['boolean', 'string', 'number', 'json'] as const
export type FlagType = (typeof flagTypes)[number]

function isJson(value: string) {
  try {
    JSON.parse(value)
    return true
  } catch {
    return false
  }
}

// The form edits every variation value as text. Per type: whether that text fits, and the
// message when it does not. A Record over the types, so a new type cannot skip either.
const valueChecks: Record<
  FlagType,
  { fits: (value: string) => boolean; message: string }
> = {
  boolean: {
    fits: (value) => value === 'true' || value === 'false',
    message: 'Choose true or false',
  },
  // Any text is a string, so this message never shows.
  string: { fits: () => true, message: '' },
  number: {
    // Number('') is 0, so a blank value is ruled out first.
    fits: (value) => value.trim() !== '' && Number.isFinite(Number(value)),
    message: 'Enter a number',
  },
  json: { fits: isJson, message: 'Enter valid JSON' },
}

export const valueFitsType = (type: FlagType, value: string) =>
  valueChecks[type].fits(value)

const variationSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Enter a name'),
  value: z.string(),
})

// One free key/value pair of the flag's metadata. The Description field owns `description`.
const metadataSchema = z.object({
  id: z.string(),
  key: z
    .string()
    .refine((key) => key.trim() !== '', 'Enter a key')
    .refine(
      (key) => key !== 'description',
      'Use the Description field for description',
    ),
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
    // Any characters, as in GoFeatureFlag: a JSON key can be any string.
    key: z.string().refine((key) => key.trim() !== '', 'Enter a flag key'),
    description: z.string(),
    metadata: z.array(metadataSchema),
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
          message: valueChecks[flag.type].message,
        })
      }
    })
    const keys = flag.metadata.map((entry) => entry.key)
    keys.forEach((key, i) => {
      if (key.trim() !== '' && keys.indexOf(key) !== keys.lastIndexOf(key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['metadata', i, 'key'],
          message: 'Metadata keys must be unique',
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
export type Metadata = Flag['metadata'][number]
export type Rule = Flag['rules'][number]
