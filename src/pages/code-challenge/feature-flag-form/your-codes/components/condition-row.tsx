import { useId } from 'react'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { OPERATORS } from '../schema/operators'
import type { Operator } from '../schema/operators'
import { tap } from './classes'
import { fieldError } from './field-error'
import type { AnyForm } from './rule-group'

// Offered in the attribute input; any other attribute can still be typed.
const attributeSuggestions = ['role', 'group', 'email', 'targetingKey']

// The attribute and value grow from 8rem and wrap onto their own lines when the row is narrow
// (a phone, or a deeply nested group), so no control is squeezed below a usable width.
const grow = 'min-w-0 flex-[1_1_8rem] space-y-1'

// `label` names the row ("Group 1.2 condition 1"); each control's name starts with it.
type Props = {
  form: AnyForm
  name: string
  label: string
  onRemove: () => void
}

export function ConditionRow({ form, name, label, onRemove }: Props) {
  const suggestionsId = useId()
  return (
    <div className="flex flex-wrap items-start gap-2">
      <form.Field name={`${name}.attribute`}>
        {(field) => {
          const { aria, error } = fieldError(field)
          return (
            <div className={grow}>
              <Input
                {...aria}
                aria-label={`${label} attribute`}
                className={tap}
                placeholder="Attribute"
                list={suggestionsId}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              <datalist id={suggestionsId}>
                {attributeSuggestions.map((attribute) => (
                  <option key={attribute} value={attribute} />
                ))}
              </datalist>
              {error}
            </div>
          )
        }}
      </form.Field>
      {/* The value input is rendered inside the operator's field, so it follows the operator. */}
      <form.Field name={`${name}.operator`}>
        {(field) => {
          // Same stale pass as in RuleGroup: a moved row reads its old path once.
          const operator: Operator | undefined = field.state.value
          if (operator === undefined) return null
          const { input } = OPERATORS[operator]
          return (
            <>
              <select
                aria-label={`${label} operator`}
                className={`${tap} rounded-lg border border-input bg-background px-2 text-base sm:text-sm`}
                value={operator}
                onChange={(e) => field.handleChange(e.target.value)}
              >
                {Object.entries(OPERATORS).map(([key, { label: text }]) => (
                  <option key={key} value={key}>
                    {text}
                  </option>
                ))}
              </select>
              {input !== 'none' && (
                <form.Field name={`${name}.value`}>
                  {(sub) => {
                    const { aria, error } = fieldError(sub)
                    return (
                      <div className={grow}>
                        <Input
                          {...aria}
                          aria-label={`${label} ${
                            input === 'list'
                              ? 'values, comma-separated'
                              : 'value'
                          }`}
                          className={tap}
                          placeholder={
                            input === 'list' ? 'beta, alpha' : 'Value'
                          }
                          value={sub.state.value}
                          onChange={(e) => sub.handleChange(e.target.value)}
                        />
                        {error}
                      </div>
                    )
                  }}
                </form.Field>
              )}
            </>
          )
        }}
      </form.Field>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={tap}
        aria-label={`Remove ${label}`}
        onClick={onRemove}
      >
        Remove
      </Button>
    </div>
  )
}
