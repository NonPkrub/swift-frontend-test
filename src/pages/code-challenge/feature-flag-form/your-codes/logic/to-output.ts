import type { Flag, FlagType, Variation } from '../schema/flag'
import type { Serve } from '../schema/serve'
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
    ...served(rule.serve, flag.variations),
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
        defaultRule: served(flag.defaultRule, flag.variations),
        ...(Object.keys(metadata).length === 0 ? {} : { metadata }),
        ...(flag.enabled ? {} : { disable: true }),
        ...(flag.trackEvents ? {} : { trackEvents: false }),
        ...(version === '' ? {} : { version }),
      },
    },
  }
}

// What a rule or the default serves, in GoFeatureFlag's keys. A rule's single variation keeps
// the brief's single-number percentage before it (ADR 0002); a percentage rollout puts a
// variation -> weight map in its place.
function served(serve: Serve, variations: Array<Variation>) {
  switch (serve.kind) {
    case 'variation':
      return {
        ...('percentage' in serve && serve.percentage !== ''
          ? { percentage: Number(serve.percentage) }
          : {}),
        variation: serve.variation,
      }
    case 'percentage':
      return {
        percentage: Object.fromEntries(
          variations.map((v) => [v.name, Number(serve.weights[v.id] ?? '')]),
        ),
      }
    case 'progressive':
      return {
        progressiveRollout: {
          initial: step(serve.initial),
          end: step(serve.end),
        },
      }
  }
}

// datetime-local text is local time; toISOString writes that instant in UTC.
const step = ({
  variation,
  percentage,
  date,
}: {
  variation: string
  percentage: string
  date: string
}) => ({
  variation,
  percentage: Number(percentage),
  date: new Date(date).toISOString(),
})

// The text the form holds -> the value the output prints. A Record over the types, so a new
// type cannot fall through to a string.
const typedValue: Record<FlagType, (value: string) => unknown> = {
  boolean: (value) => value === 'true',
  string: (value) => value,
  number: Number,
  json: (value) => JSON.parse(value),
}
