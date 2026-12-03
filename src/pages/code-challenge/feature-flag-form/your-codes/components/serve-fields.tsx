import type { ComponentProps, ReactNode } from 'react'
import { Input } from '#/components/ui/input'
import { newServe } from '../logic/factories'
import type { ServeKind } from '../schema/serve'
import { labelText, selectClass, tap } from './classes'
import { fieldError } from './field-error'
import type { FlagForm, ServeName } from './use-flag-form'
import { VariationSelect } from './variation-select'

// The serve modes, in GoFeatureFlag's words.
const modes = [
  { kind: 'variation', label: 'variation' },
  { kind: 'percentage', label: 'percentage rollout' },
  { kind: 'progressive', label: 'progressive rollout' },
] as const satisfies ReadonlyArray<{ kind: ServeKind; label: string }>

const percentInput = { type: 'number', min: 0, max: 100, step: 1 } as const

type Props = {
  form: FlagForm
  name: ServeName
  // Read only by screen readers, before each label, so each rule's controls have their own
  // names ("Rule 2 Serve mode") while the screen shows just "Serve mode".
  context?: string
}

// What a rule or the default rule serves: the mode select, then that mode's fields. Only the
// mode is subscribed here, so typing in a mode's field re-renders that field alone.
export function ServeFields({ form, name, context }: Props) {
  const sr = context && <span className="sr-only">{context} </span>
  return (
    <form.Field name={`${name}.kind`}>
      {(field) => {
        // Same stale pass as in RuleGroup: a moved rule renders once with its old path.
        const kind: ServeKind | undefined = field.state.value
        // TanStack types the value as always present; that stale pass reads undefined.
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        if (kind === undefined) return null
        return (
          <div className="space-y-3">
            <label className="block w-fit space-y-1">
              <span className={labelText}>{sr}Serve mode</span>
              <select
                className={selectClass}
                value={kind}
                onChange={(e) => {
                  // A new mode replaces the whole serve, so no field of the old mode is left.
                  const next = modes.find(
                    (mode) => mode.kind === e.target.value,
                  )
                  if (next === undefined) return
                  form.setFieldValue(
                    name,
                    newServe(next.kind, form.getFieldValue('variations')),
                  )
                }}
              >
                {modes.map((mode) => (
                  <option key={mode.kind} value={mode.kind}>
                    {mode.label}
                  </option>
                ))}
              </select>
            </label>
            {kind === 'variation' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <VariationSelect
                  form={form}
                  name={`${name}.variation`}
                  label="Serve"
                  context={context}
                />
                {name !== 'defaultRule' && (
                  <ServeInput
                    form={form}
                    name={`${name}.percentage`}
                    label={<>{sr}Rollout percentage</>}
                    placeholder="Empty: every match"
                    {...percentInput}
                  />
                )}
              </div>
            )}
            {kind === 'percentage' && (
              <fieldset className="min-w-0 space-y-2">
                <legend className={labelText}>{sr}Weights</legend>
                <form.Subscribe selector={(state) => state.values.variations}>
                  {(variations) => (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {variations.map((variation) => (
                        <ServeInput
                          key={variation.id}
                          form={form}
                          name={`${name}.weights.${variation.id}`}
                          label={
                            <>
                              <span className="sr-only">
                                {context && `${context} `}Weight for{' '}
                              </span>
                              {variation.name}
                            </>
                          }
                          placeholder="0"
                          {...percentInput}
                        />
                      ))}
                    </div>
                  )}
                </form.Subscribe>
                {/* The total comes from typing in the weights, never from touching it, so it
                    shows untouched. It is its own field, so a keystroke re-renders this line
                    and the typed weight only. */}
                <form.Field name={`${name}.weights`}>
                  {(total) => fieldError(total, true).error}
                </form.Field>
              </fieldset>
            )}
            {kind === 'progressive' && (
              <div className="grid gap-3 sm:grid-cols-2">
                {(['initial', 'end'] as const).map((at) => {
                  const title = at === 'initial' ? 'Initial' : 'End'
                  return (
                    <div key={at} className="space-y-3">
                      <VariationSelect
                        form={form}
                        name={`${name}.${at}.variation`}
                        label={`${title} variation`}
                        context={context}
                      />
                      <ServeInput
                        form={form}
                        name={`${name}.${at}.percentage`}
                        label={
                          <>
                            {sr}
                            {title} percentage
                          </>
                        }
                        {...percentInput}
                      />
                      <ServeInput
                        form={form}
                        name={`${name}.${at}.date`}
                        label={
                          <>
                            {sr}
                            {title} date
                          </>
                        }
                        type="datetime-local"
                        // A new rollout starts with blank dates, and a half-typed date
                        // never fires a change, so wait-until-touched would hide them.
                        showUntouched
                      />
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )
      }}
    </form.Field>
  )
}

type InputName =
  | `rules[${number}].serve.percentage`
  | `${ServeName}.weights.${string}`
  | `${ServeName}.${'initial' | 'end'}.${'percentage' | 'date'}`

// A labelled input with its error, for a serve's percentages, weights and dates.
function ServeInput({
  form,
  name,
  label,
  showUntouched = false,
  ...input
}: {
  form: FlagForm
  name: InputName
  label: ReactNode
  showUntouched?: boolean
} & Omit<ComponentProps<typeof Input>, 'form' | 'name'>) {
  return (
    <form.Field name={name}>
      {(field) => {
        const { aria, error } = fieldError(field, showUntouched)
        return (
          <div className="space-y-1">
            <label className="block space-y-1">
              <span className={labelText}>{label}</span>
              <Input
                {...input}
                {...aria}
                className={tap}
                // A variation added after the switch has no weight yet: blank, which counts as 0.
                value={field.state.value ?? ''}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </label>
            {error}
          </div>
        )
      }}
    </form.Field>
  )
}
