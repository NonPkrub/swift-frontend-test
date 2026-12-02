import type { ReactFormExtendedApi } from '@tanstack/react-form'
import { Button } from '#/components/ui/button'
import { newCondition, newGroup } from '../logic/factories'
import type { Group } from '../schema/group'
import { ConditionRow } from './condition-row'

// TanStack Form types field names with DeepKeys<values>, which has no depth limit, so a
// recursive Group fails with TS2589 (withForm and withFieldGroup alike). This component
// therefore takes the form untyped plus a path string and recurses on `${name}.members[i]`.
// The form-level Zod schema still validates the real shape. Only `Field` is picked, so a
// typed parent form can be passed in.
// prettier-ignore
export type AnyForm = Pick<ReactFormExtendedApi<any, any, any, any, any, any, any, any, any, any, any, any>, 'Field'>

type Props = { form: AnyForm; name: string; onRemove?: () => void }

export function RuleGroup({ form, name, onRemove }: Props) {
  return (
    <fieldset className="space-y-2 rounded-lg border border-border p-3">
      <legend className="px-1 text-sm font-medium">Group</legend>
      <form.Field name={`${name}.combinator`}>
        {(field) => (
          <select
            aria-label="Combinator"
            className="h-8 rounded-md border border-input bg-background px-2 text-sm"
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
          >
            <option value="and">and</option>
            <option value="or">or</option>
          </select>
        )}
      </form.Field>
      <form.Field name={`${name}.members`} mode="array">
        {(field) => {
          // When this group moves to a new index, TanStack runs this once more with the old
          // path before re-rendering with the new one. After a remove that path is gone.
          const members: Group['members'] | undefined = field.state.value
          if (members === undefined) return null
          const error = field.state.meta.errors[0]?.message
          return (
            <div className="space-y-2">
              {members.map((member, i) =>
                member.kind === 'group' ? (
                  <RuleGroup
                    key={member.id}
                    form={form}
                    name={`${name}.members[${i}]`}
                    onRemove={() => field.removeValue(i)}
                  />
                ) : (
                  <ConditionRow
                    key={member.id}
                    form={form}
                    name={`${name}.members[${i}]`}
                    onRemove={() => field.removeValue(i)}
                  />
                ),
              )}
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => field.pushValue(newCondition())}
                >
                  Add condition
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => field.pushValue(newGroup())}
                >
                  Add group
                </Button>
                {onRemove && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onRemove}
                  >
                    Remove group
                  </Button>
                )}
              </div>
            </div>
          )
        }}
      </form.Field>
    </fieldset>
  )
}
