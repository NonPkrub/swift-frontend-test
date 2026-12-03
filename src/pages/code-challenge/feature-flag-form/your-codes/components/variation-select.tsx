import { labelText, selectClass } from './classes'
import { fieldError } from './field-error'
import type { FlagForm, ServeName } from './use-flag-form'

type Props = {
  form: FlagForm
  name: `${ServeName}.variation` | `${ServeName}.${'initial' | 'end'}.variation`
  label: string
  // Read only by screen readers, before the label, so each rule's select has its own name
  // ("Rule 2 Serve") while the screen shows just "Serve".
  context?: string
}

// A select over the flag's current variation names. When the chosen name is renamed or
// removed, no option matches, so React shows the first enabled option ("Choose a variation")
// and the schema's error appears below without the field being touched.
export function VariationSelect({ form, name, label, context }: Props) {
  return (
    <form.Field name={name}>
      {(field) => {
        const { aria, error } = fieldError(field, true)
        return (
          <div className="space-y-1">
            <label className="block space-y-1">
              <span className={labelText}>
                {context && <span className="sr-only">{context} </span>}
                {label}
              </span>
              <form.Subscribe selector={(state) => state.values.variations}>
                {(variations) => (
                  <select
                    {...aria}
                    className={selectClass}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  >
                    <option value="">Choose a variation</option>
                    {variations.map((variation) => (
                      <option key={variation.id} value={variation.name}>
                        {variation.name}
                      </option>
                    ))}
                  </select>
                )}
              </form.Subscribe>
            </label>
            {error}
          </div>
        )
      }}
    </form.Field>
  )
}
