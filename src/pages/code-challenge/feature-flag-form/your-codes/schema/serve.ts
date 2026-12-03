import { z } from 'zod'

// What a targeting rule or the default rule serves. GoFeatureFlag's editor offers three modes, so
// a serve is a discriminated union on `kind`: each mode holds only its own fields, and Zod picks
// the mode's schema by `kind`.

const PERCENT_ERROR = 'Enter a whole number from 0 to 100'

// Percentages are kept as text like variation values: blank, or a whole number from 0 to 100.
// Blank means "no percentage" for a rule's single percentage and 0 everywhere else.
const isPercent = (value: string) =>
  value === '' || (/^\d+$/.test(value) && Number(value) <= 100)

const percentText = z.string().refine(isPercent, PERCENT_ERROR)

const variationServe = z.object({
  kind: z.literal('variation'),
  variation: z.string(),
})

// A weight per variation, keyed by the variation's id so a rename keeps its weight. A variation
// added later has none yet, hence partial. Which weights count depends on the current
// variations, so the flag checks them (serveIssues).
const percentageServe = z.object({
  kind: z.literal('percentage'),
  weights: z.partialRecord(z.string(), z.string()),
})

// datetime-local text, such as 2026-01-01T09:00 (local time).
const step = z.object({
  variation: z.string(),
  percentage: percentText,
  date: z
    .string()
    .refine((date) => !Number.isNaN(Date.parse(date)), 'Enter a date'),
})

const progressiveServe = z.object({
  kind: z.literal('progressive'),
  initial: step,
  end: step,
})

// Only a rule's single variation carries the brief's single-number percentage (ADR 0002).
export const ruleServeSchema = z.discriminatedUnion('kind', [
  variationServe.extend({ percentage: percentText }),
  percentageServe,
  progressiveServe,
])
export const defaultServeSchema = z.discriminatedUnion('kind', [
  variationServe,
  percentageServe,
  progressiveServe,
])

export type RuleServe = z.infer<typeof ruleServeSchema>
export type Serve = RuleServe | z.infer<typeof defaultServeSchema>
export type ServeKind = Serve['kind']

// The checks that need the flag's variations, or two fields at once. Paths are relative to the
// serve; the flag prefixes them.
export function serveIssues(
  serve: Serve,
  variations: Array<{ id: string; name: string }>,
) {
  const issues: Array<{ path: Array<string>; message: string }> = []
  const mustExist = (variation: string, path: Array<string>) => {
    if (!variations.some((v) => v.name === variation)) {
      issues.push({ path, message: 'Choose one of the variations' })
    }
  }
  switch (serve.kind) {
    case 'variation':
      mustExist(serve.variation, ['variation'])
      break
    case 'percentage': {
      // A removed variation's weight is ignored; a new variation's missing weight is 0.
      const weights = variations.map((v) => serve.weights[v.id] ?? '')
      weights.forEach((weight, i) => {
        if (!isPercent(weight)) {
          issues.push({
            path: ['weights', variations[i].id],
            message: PERCENT_ERROR,
          })
        }
      })
      const total = weights.reduce((sum, weight) => sum + Number(weight), 0)
      if (weights.every(isPercent) && total !== 100) {
        issues.push({
          path: ['weights'],
          message: `Weights must add up to 100 (now ${total})`,
        })
      }
      break
    }
    case 'progressive':
      mustExist(serve.initial.variation, ['initial', 'variation'])
      mustExist(serve.end.variation, ['end', 'variation'])
      // An unparsable date is NaN, which compares false, so only real dates are compared.
      if (Date.parse(serve.end.date) <= Date.parse(serve.initial.date)) {
        issues.push({
          path: ['end', 'date'],
          message: 'Pick an end date after the initial date',
        })
      }
  }
  return issues
}
