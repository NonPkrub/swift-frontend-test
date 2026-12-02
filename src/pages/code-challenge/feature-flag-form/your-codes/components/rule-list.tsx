import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { newRule } from '../logic/factories'
import { FieldError } from './field-error'
import { RuleGroup } from './rule-group'
import type { FlagForm } from './use-flag-form'
import { VariationSelect } from './variation-select'

// Targeting rules in priority order: the first rule that matches wins. Each rule is keyed by its
// id, so moving it carries its inputs along; labels name the position ("Rule 2").
export function RuleList({ form }: { form: FlagForm }) {
  return (
    <form.Field name="rules" mode="array">
      {(field) => {
        const rules = field.state.value
        return (
          <div className="space-y-3">
            {rules.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No rules: every request gets the default rule.
              </p>
            )}
            {rules.map((rule, i) => {
              const n = i + 1
              return (
                <fieldset
                  key={rule.id}
                  aria-label={`Rule ${n}`}
                  className="space-y-3 rounded-lg border border-border p-3"
                >
                  <div className="flex items-center gap-2">
                    <form.Field name={`rules[${i}].name`}>
                      {(sub) => (
                        <Input
                          aria-label={`Rule ${n} name`}
                          value={sub.state.value}
                          onChange={(e) => sub.handleChange(e.target.value)}
                        />
                      )}
                    </form.Field>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Move rule ${n} up`}
                      disabled={i === 0}
                      onClick={() => field.moveValue(i, i - 1)}
                    >
                      Up
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Move rule ${n} down`}
                      disabled={i === rules.length - 1}
                      onClick={() => field.moveValue(i, i + 1)}
                    >
                      Down
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove rule ${n}`}
                      onClick={() => field.removeValue(i)}
                    >
                      Remove
                    </Button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <VariationSelect
                      form={form}
                      name={`rules[${i}].variation`}
                      label="Serve"
                    />
                    <form.Field name={`rules[${i}].percentage`}>
                      {(sub) => (
                        <label className="block space-y-1">
                          <span className="text-sm font-medium">
                            Rollout percentage
                          </span>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={1}
                            placeholder="Empty: every match"
                            value={sub.state.value}
                            onChange={(e) => sub.handleChange(e.target.value)}
                          />
                          <FieldError meta={sub.state.meta} />
                        </label>
                      )}
                    </form.Field>
                  </div>
                  <RuleGroup
                    form={form}
                    name={`rules[${i}].group`}
                    label="Group 1"
                  />
                </fieldset>
              )
            })}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => field.pushValue(newRule(rules.length + 1))}
            >
              Add rule
            </Button>
          </div>
        )
      }}
    </form.Field>
  )
}
