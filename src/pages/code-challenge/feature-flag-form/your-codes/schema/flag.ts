import { z } from 'zod'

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

export const flagSchema = z
  .object({
    key: z
      .string()
      .regex(
        /^[a-z0-9-]+$/,
        'Enter a key using lowercase letters, digits and hyphens',
      ),
    description: z.string(),
    enabled: z.boolean(),
    type: z.enum(flagTypes),
    variations: z.array(variationSchema).min(2, 'Add at least two variations'),
    defaultVariation: z.string(),
  })
  // Rules that compare fields with each other. Each issue names the exact path of the field
  // it belongs to, so the form shows it under that field.
  .superRefine((flag, ctx) => {
    const names = flag.variations.map((variation) => variation.name)
    flag.variations.forEach((variation, i) => {
      if (variation.name !== '' && names.indexOf(variation.name) !== i) {
        ctx.addIssue({
          code: 'custom',
          path: ['variations', i, 'name'],
          message: 'Variation names must be unique',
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
