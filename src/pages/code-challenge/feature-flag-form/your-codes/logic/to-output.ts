import type { Flag, FlagType } from '../schema/flag'
import { buildQuery } from './query'

// Form values -> the GoFeatureFlag config the preview shows. Ids never reach the output, and
// optional keys are added only when they carry something (no empty metadata, no disable: false,
// no trackEvents: true, no blank version, no empty targeting). Keys are written in the brief's
// order, which JSON.stringify keeps.
export function toOutput(flag: Flag) {
  const description = flag.description.trim()
  const metadata = {
    ...(description === '' ? {} : { description }),
    ...Object.fromEntries(
      flag.metadata.map((entry) => [entry.key, entry.value]),
    ),
  }
  const version = flag.version.trim()
  const targeting = flag.rules.map((rule) => ({
    query: buildQuery(rule.group),
    ...(rule.percentage === '' ? {} : { percentage: Number(rule.percentage) }),
    variation: rule.variation,
  }))
  return {
    flags: {
      [flag.key]: {
        variations: Object.fromEntries(
          flag.variations.map((variation) => [
            variation.name,
            typedValue[flag.type](variation.value),
          ]),
        ),
        ...(targeting.length === 0 ? {} : { targeting }),
        defaultRule: { variation: flag.defaultVariation },
        ...(Object.keys(metadata).length === 0 ? {} : { metadata }),
        ...(flag.enabled ? {} : { disable: true }),
        ...(flag.trackEvents ? {} : { trackEvents: false }),
        ...(version === '' ? {} : { version }),
      },
    },
  }
}

// The text the form holds -> the value the output prints. A Record over the types, so a new
// type cannot fall through to a string.
const typedValue: Record<FlagType, (value: string) => unknown> = {
  boolean: (value) => value === 'true',
  string: (value) => value,
  number: Number,
  json: (value) => JSON.parse(value),
}
