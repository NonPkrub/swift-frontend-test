import { Editor } from '@monaco-editor/react'
import { useStore } from '@tanstack/react-form'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { newVariation } from '../logic/factories'
import { toOutput } from '../logic/to-output'
import { flagTypes, valueFitsType } from '../schema/flag'
import type { Flag, FlagType } from '../schema/flag'
import { FieldError } from './field-error'
import { RuleList } from './rule-list'
import { useFlagForm } from './use-flag-form'
import { VariationSelect } from './variation-select'

const selectClass =
  'block h-8 w-full rounded-lg border border-input bg-background px-2 text-sm'
const sectionClass = 'space-y-3 rounded-xl border border-border p-4'

export function FlagEditor() {
  const form = useFlagForm()
  // Re-renders this component only when the type changes, to swap the value inputs.
  const type = useStore(form.store, (state) => state.values.type)

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <fieldset className={sectionClass}>
          <legend className="px-1 font-semibold">Flag</legend>
          <form.Field name="key">
            {(field) => (
              <label className="block space-y-1">
                <span className="text-sm font-medium">Flag key</span>
                <Input
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                <FieldError meta={field.state.meta} />
              </label>
            )}
          </form.Field>
          <form.Field name="description">
            {(field) => (
              <label className="block space-y-1">
                <span className="text-sm font-medium">Description</span>
                <Input
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </label>
            )}
          </form.Field>
          <form.Field name="enabled">
            {(field) => (
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={field.state.value}
                  onChange={(e) => field.handleChange(e.target.checked)}
                />
                Enabled
              </label>
            )}
          </form.Field>
        </fieldset>

        <fieldset className={sectionClass}>
          <legend className="px-1 font-semibold">Variations</legend>
          <form.Field name="type">
            {(field) => (
              <label className="block space-y-1">
                <span className="text-sm font-medium">Type</span>
                <select
                  className={selectClass}
                  value={field.state.value}
                  onChange={(e) => {
                    const next = e.target.value as FlagType
                    field.handleChange(next)
                    // Clear values that no longer fit, so a number flag never holds "true".
                    form.getFieldValue('variations').forEach((variation, i) => {
                      if (!valueFitsType(next, variation.value)) {
                        form.setFieldValue(`variations[${i}].value`, '')
                      }
                    })
                  }}
                >
                  {flagTypes.map((flagType) => (
                    <option key={flagType} value={flagType}>
                      {flagType}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </form.Field>
          <form.Field name="variations" mode="array">
            {(field) => (
              <div className="space-y-2">
                {field.state.value.map((variation, i) => (
                  <div key={variation.id} className="flex items-start gap-2">
                    <form.Field name={`variations[${i}].name`}>
                      {(sub) => (
                        <div className="flex-1 space-y-1">
                          <Input
                            aria-label={`Variation ${i + 1} name`}
                            placeholder="Name"
                            value={sub.state.value}
                            onChange={(e) => sub.handleChange(e.target.value)}
                          />
                          <FieldError meta={sub.state.meta} />
                        </div>
                      )}
                    </form.Field>
                    <form.Field name={`variations[${i}].value`}>
                      {(sub) => (
                        <div className="flex-1 space-y-1">
                          {type === 'boolean' ? (
                            <select
                              aria-label={`Variation ${i + 1} value`}
                              className={selectClass}
                              value={sub.state.value}
                              onChange={(e) => sub.handleChange(e.target.value)}
                            >
                              <option value="">Choose a value</option>
                              <option value="true">true</option>
                              <option value="false">false</option>
                            </select>
                          ) : (
                            <Input
                              aria-label={`Variation ${i + 1} value`}
                              placeholder="Value"
                              type={type === 'number' ? 'number' : 'text'}
                              step="any"
                              value={sub.state.value}
                              onChange={(e) => sub.handleChange(e.target.value)}
                            />
                          )}
                          <FieldError meta={sub.state.meta} />
                        </div>
                      )}
                    </form.Field>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove variation ${i + 1}`}
                      onClick={() => field.removeValue(i)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                <FieldError meta={field.state.meta} />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => field.pushValue(newVariation())}
                >
                  Add variation
                </Button>
              </div>
            )}
          </form.Field>
        </fieldset>

        <fieldset className={sectionClass}>
          <legend className="px-1 font-semibold">Targeting rules</legend>
          <RuleList form={form} />
        </fieldset>

        <fieldset className={sectionClass}>
          <legend className="px-1 font-semibold">Default rule</legend>
          <VariationSelect form={form} name="defaultVariation" label="Serve" />
        </fieldset>
      </div>

      <section className="space-y-2 lg:sticky lg:top-4">
        <h2 className="font-semibold">JSON preview</h2>
        <form.Subscribe selector={(state) => state.values}>
          {(values) => (
            <Editor
              height="32rem"
              language="json"
              // The form types each group as unknown (use-flag-form.ts); the values are a Flag.
              value={JSON.stringify(toOutput(values as Flag), null, 2)}
              options={{
                readOnly: true,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
              }}
            />
          )}
        </form.Subscribe>
      </section>
    </div>
  )
}
