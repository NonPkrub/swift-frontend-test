import { useId } from 'react'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { OPERATORS } from '../schema/operators'
import type { Operator } from '../schema/operators'
import { FieldError } from './field-error'
import type { AnyForm } from './rule-group'

// Offered in the attribute input; any other attribute can still be typed.
const attributeSuggestions = ['role', 'group', 'email', 'targetingKey']

type Props = { form: AnyForm; name: string; onRemove: () => void }

export function ConditionRow({ form, name, onRemove }: Props) {
  const suggestionsId = useId()
  return (
    <div className="flex flex-wrap items-start gap-2">
      <form.Field name={`${name}.attribute`}>
        {(field) => (
          <div className="flex-1 space-y-1">
            <Input
              aria-label="Attribute"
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
            <FieldError meta={field.state.meta} />
          </div>
        )}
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
                aria-label="Operator"
                className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
                value={operator}
                onChange={(e) => field.handleChange(e.target.value)}
              >
                {Object.entries(OPERATORS).map(([key, { label }]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              {input !== 'none' && (
                <form.Field name={`${name}.value`}>
                  {(sub) => (
                    <div className="flex-1 space-y-1">
                      <Input
                        aria-label={
                          input === 'list' ? 'Values, comma-separated' : 'Value'
                        }
                        placeholder={input === 'list' ? 'beta, alpha' : 'Value'}
                        value={sub.state.value}
                        onChange={(e) => sub.handleChange(e.target.value)}
                      />
                      <FieldError meta={sub.state.meta} />
                    </div>
                  )}
                </form.Field>
              )}
            </>
          )
        }}
      </form.Field>
      <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
        Remove condition
      </Button>
    </div>
  )
}
