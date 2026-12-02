import type { ReactFormExtendedApi } from '@tanstack/react-form'
import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'
import { newCondition, newGroup } from '../logic/factories'
import type { Group } from '../schema/group'
import { tap } from './classes'
import { ConditionRow } from './condition-row'
import { fieldError } from './field-error'

// TanStack Form types field names with DeepKeys<values>, which has no depth limit, so a
// recursive Group fails with TS2589 (withForm and withFieldGroup alike). This component
// therefore takes the form untyped plus a path string and recurses on `${name}.members[i]`.
// The form-level Zod schema still validates the real shape. Only `Field` is picked, so a
// typed parent form can be passed in.
// prettier-ignore
export type AnyForm = Pick<ReactFormExtendedApi<any, any, any, any, any, any, any, any, any, any, any, any>, 'Field'>

// `label` numbers groups like document sections: a rule's root is "Group 1", the second group
// inside it "Group 1.2". It is the group's legend, and each control the group owns is named after
// it, as are its conditions ("Group 1.2 condition 1"). `onRemove` is set only on nested groups:
// the root cannot be removed, and only nested groups are indented.
type Props = {
  form: AnyForm
  name: string
  label: string
  onRemove?: () => void
}

export function RuleGroup({ form, name, label, onRemove }: Props) {
  return (
    <form.Field name={`${name}.members`} mode="array">
      {(field) => {
        // When this group moves to a new index, TanStack runs this once more with the old
        // path before re-rendering with the new one. After a remove that path is gone.
        const members: Group['members'] | undefined = field.state.value
        if (members === undefined) return null
        // An empty group's error comes from removing its last member, so it shows untouched.
        // It is linked to the fieldset, so a screen reader reads it with the group's name.
        const { aria, error } = fieldError(field, true)
        // A member's number counts only the members of its own kind up to it.
        const count = (i: number, kind: 'condition' | 'group') =>
          members.slice(0, i + 1).filter((m) => m.kind === kind).length
        return (
          <fieldset
            aria-describedby={aria['aria-describedby']}
            className={cn(
              'min-w-0 space-y-3 rounded-lg border border-input p-2 sm:p-3',
              onRemove && 'ml-2 sm:ml-4',
            )}
          >
            <legend className="px-1 text-sm font-medium">{label}</legend>
            <form.Field name={`${name}.combinator`}>
              {(sub) => (
                <select
                  aria-label={`${label} combinator`}
                  className={`${tap} rounded-lg border border-input bg-background px-2 text-base sm:text-sm`}
                  value={sub.state.value}
                  onChange={(e) => sub.handleChange(e.target.value)}
                >
                  <option value="and">and</option>
                  <option value="or">or</option>
                </select>
              )}
            </form.Field>
            {members.map((member, i) =>
              member.kind === 'condition' ? (
                <ConditionRow
                  key={member.id}
                  form={form}
                  name={`${name}.members[${i}]`}
                  label={`${label} condition ${count(i, 'condition')}`}
                  onRemove={() => field.removeValue(i)}
                />
              ) : (
                <RuleGroup
                  key={member.id}
                  form={form}
                  name={`${name}.members[${i}]`}
                  label={`${label}.${count(i, 'group')}`}
                  onRemove={() => field.removeValue(i)}
                />
              ),
            )}
            {error}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={tap}
                aria-label={`Add condition to ${label}`}
                onClick={() => field.pushValue(newCondition())}
              >
                Add condition
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={tap}
                aria-label={`Add group to ${label}`}
                onClick={() => field.pushValue(newGroup())}
              >
                Add group
              </Button>
              {onRemove && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={tap}
                  aria-label={`Remove ${label}`}
                  onClick={onRemove}
                >
                  Remove group
                </Button>
              )}
            </div>
          </fieldset>
        )
      }}
    </form.Field>
  )
}
