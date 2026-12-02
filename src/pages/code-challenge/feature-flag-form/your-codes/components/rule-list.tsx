import { useRef } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { newRule } from '../logic/factories'
import { tap } from './classes'
import { fieldError } from './field-error'
import { RuleGroup } from './rule-group'
import type { FlagForm } from './use-flag-form'
import { VariationSelect } from './variation-select'

// Targeting rules in priority order: the first rule that matches wins. Each rule is keyed by its
// id, so moving it carries its inputs along; labels name the position ("Rule 2").
export function RuleList({ form }: { form: FlagForm }) {
  const listRef = useRef<HTMLDivElement>(null)
  return (
    <form.Field name="rules" mode="array">
      {(field) => {
        const rules = field.state.value
        // Focus stays on the moved rule's button, so pressing it again keeps moving that rule.
        // At the top or bottom that button is disabled, so its opposite takes focus. The button
        // is found by its name after the move ("Move rule 1 down"): rule ids are random per
        // render environment, so they stay out of the DOM (server and client would disagree).
        const move = (from: number, to: number) => {
          flushSync(() => field.moveValue(from, to))
          const last = rules.length - 1
          const button =
            to < from ? (to === 0 ? 'down' : 'up') : to === last ? 'up' : 'down'
          listRef.current
            ?.querySelector<HTMLElement>(
              `[aria-label="Move rule ${to + 1} ${button}"]`,
            )
            ?.focus()
        }
        return (
          <div ref={listRef} className="space-y-3">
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
                  className="min-w-0 space-y-3 rounded-lg border border-border p-2 sm:p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <form.Field name={`rules[${i}].name`}>
                      {(sub) => (
                        <Input
                          aria-label={`Rule ${n} name`}
                          className={`${tap} basis-40 flex-1`}
                          value={sub.state.value}
                          onChange={(e) => sub.handleChange(e.target.value)}
                        />
                      )}
                    </form.Field>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className={tap}
                        aria-label={`Move rule ${n} up`}
                        disabled={i === 0}
                        onClick={() => move(i, i - 1)}
                      >
                        Up
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className={tap}
                        aria-label={`Move rule ${n} down`}
                        disabled={i === rules.length - 1}
                        onClick={() => move(i, i + 1)}
                      >
                        Down
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className={tap}
                        aria-label={`Remove rule ${n}`}
                        onClick={() => field.removeValue(i)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <VariationSelect
                      form={form}
                      name={`rules[${i}].variation`}
                      label="Serve"
                      context={`Rule ${n}`}
                    />
                    <form.Field name={`rules[${i}].percentage`}>
                      {(sub) => {
                        const { aria, error } = fieldError(sub)
                        return (
                          <div className="space-y-1">
                            <label className="block space-y-1">
                              <span className="text-sm font-medium">
                                <span className="sr-only">Rule {n} </span>
                                Rollout percentage
                              </span>
                              <Input
                                {...aria}
                                className={tap}
                                type="number"
                                min={0}
                                max={100}
                                step={1}
                                placeholder="Empty: every match"
                                value={sub.state.value}
                                onChange={(e) =>
                                  sub.handleChange(e.target.value)
                                }
                              />
                            </label>
                            {error}
                          </div>
                        )
                      }}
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
              className={tap}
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
