import { FieldError } from './field-error'
import type { FlagForm } from './use-flag-form'

type Props = {
  form: FlagForm
  name: 'defaultVariation' | `rules[${number}].variation`
  label: string
}

// A select over the flag's current variation names. When the chosen name is renamed or
// removed, no option matches, so React shows the first enabled option ("Choose a variation")
// and the schema's error appears below without the field being touched.
export function VariationSelect({ form, name, label }: Props) {
  return (
    <form.Field name={name}>
      {(field) => (
        <label className="block space-y-1">
          <span className="text-sm font-medium">{label}</span>
          <form.Subscribe selector={(state) => state.values.variations}>
            {(variations) => (
              <select
                className="block h-8 w-full rounded-lg border border-input bg-background px-2 text-sm"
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
          <FieldError meta={field.state.meta} showUntouched />
        </label>
      )}
    </form.Field>
  )
}
