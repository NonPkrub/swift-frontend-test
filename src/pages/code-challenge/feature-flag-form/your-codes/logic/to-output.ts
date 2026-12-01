import type { Flag, FlagType } from '../schema/flag'

// Form values -> the GoFeatureFlag config the preview shows. Ids never reach the output, and
// optional keys are added only when they carry something (no empty metadata, no disable: false).
export function toOutput(flag: Flag) {
  const description = flag.description.trim()
  return {
    flags: {
      [flag.key]: {
        variations: Object.fromEntries(
          flag.variations.map((variation) => [
            variation.name,
            typedValue(flag.type, variation.value),
          ]),
        ),
        defaultRule: { variation: flag.defaultVariation },
        ...(description === '' ? {} : { metadata: { description } }),
        ...(flag.enabled ? {} : { disable: true }),
      },
    },
  }
}

function typedValue(type: FlagType, value: string) {
  if (type === 'boolean') return value === 'true'
  if (type === 'number') return Number(value)
  return value
}
