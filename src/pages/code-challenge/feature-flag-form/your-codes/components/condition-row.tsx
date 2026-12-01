import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import type { AnyForm } from './rule-group'

type Props = { form: AnyForm; name: string; onRemove: () => void }

// ponytail: attribute + value only; operators, suggestions and per-field errors come in ticket 03.
export function ConditionRow({ form, name, onRemove }: Props) {
  return (
    <div className="flex items-center gap-2">
      <form.Field name={`${name}.attribute`}>
        {(field) => (
          <Input
            aria-label="Attribute"
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
          />
        )}
      </form.Field>
      <form.Field name={`${name}.value`}>
        {(field) => (
          <Input
            aria-label="Value"
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
          />
        )}
      </form.Field>
      <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
        Remove condition
      </Button>
    </div>
  )
}
