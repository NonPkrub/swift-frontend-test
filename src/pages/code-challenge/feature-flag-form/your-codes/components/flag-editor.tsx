import { Editor } from '@monaco-editor/react'
import { useStore } from '@tanstack/react-form'
import { useId, useRef, useState, useSyncExternalStore } from 'react'
import type { FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { cn } from '#/lib/utils'
import { newVariation } from '../logic/factories'
import { toOutput } from '../logic/to-output'
import {
  DUPLICATE_NAME,
  flagSchema,
  flagTypes,
  valueFitsType,
} from '../schema/flag'
import { focusRing, labelText, selectClass, tap } from './classes'
import { fieldError, formIssues } from './field-error'
import { MetadataList } from './metadata-list'
import { RuleList } from './rule-list'
import { ServeFields } from './serve-fields'
import { useFlagForm } from './use-flag-form'
import type { FlagForm } from './use-flag-form'

const sectionClass =
  'min-w-0 space-y-3 rounded-xl border border-border p-3 sm:p-4'

const checkboxLabel = cn('flex w-fit items-center gap-2', labelText, tap)

// Monaco paints its own colors, so it follows the page theme: the starter's theme toggle puts a
// `dark` class on <html>. The server renders no editor, so it reports light.
function useDarkPage() {
  return useSyncExternalStore(
    (onChange) => {
      const observer = new MutationObserver(onChange)
      observer.observe(document.documentElement, { attributeFilter: ['class'] })
      return () => observer.disconnect()
    },
    () => document.documentElement.classList.contains('dark'),
    () => false,
  )
}

// Swift's brief: Zod checks the data at every level before it becomes output. So the preview
// shows a flag only once the whole schema passes, and while the form is invalid it keeps the last
// valid one.
// The output text for valid form values, or undefined while any field has a problem.
// The preview and Download both read it, so the file always matches the preview.
function outputText(values: unknown) {
  const parsed = flagSchema.safeParse(values)
  return parsed.success
    ? JSON.stringify(toOutput(parsed.data), null, 2)
    : undefined
}

function download(text: string) {
  const url = URL.createObjectURL(
    new Blob([text + '\n'], { type: 'application/json' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'flags.json'
  link.click()
  URL.revokeObjectURL(url)
}

function JsonPreview({ form }: { form: FlagForm }) {
  const dark = useDarkPage()
  const values = useStore(form.store, (state) => state.values)
  const output = outputText(values)
  // React's pattern for remembering a value from an earlier render: set state while rendering,
  // only when it differs, so it settles. This holds output text, never form data.
  const [lastValid, setLastValid] = useState(output)
  if (output !== undefined && output !== lastValid) setLastValid(output)
  return (
    <Editor
      height="100%"
      language="json"
      theme={dark ? 'vs-dark' : 'light'}
      loading="Loading the preview..."
      value={output ?? lastValid}
      options={{
        readOnly: true,
        ariaLabel: 'JSON preview',
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        wordWrap: 'on',
      }}
    />
  )
}

export function FlagEditor() {
  const form = useFlagForm()
  const formId = useId()
  const formRef = useRef<HTMLFormElement>(null)
  // Re-renders this component only when the type changes, to swap the value inputs.
  const type = useStore(form.store, (state) => state.values.type)

  // Submitting touches every field, which shows every error. flushSync renders that before focus
  // moves to the first invalid control, so a keyboard user lands on a problem.
  const showProblems = (event: FormEvent) => {
    event.preventDefault()
    flushSync(() => {
      void form.handleSubmit()
    })
    formRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"]')
      ?.focus()
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <form
        id={formId}
        ref={formRef}
        noValidate
        onSubmit={showProblems}
        className={cn('min-w-0 space-y-6', focusRing)}
      >
        <fieldset className={sectionClass}>
          <legend className="px-1 font-semibold">Flag</legend>
          <form.Field name="key">
            {(field) => {
              const { aria, error } = fieldError(field)
              return (
                <div className="space-y-1">
                  <label className="block space-y-1">
                    <span className={labelText}>Flag key</span>
                    <Input
                      {...aria}
                      className={tap}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </label>
                  {error}
                </div>
              )
            }}
          </form.Field>
          <form.Field name="description">
            {(field) => (
              <label className="block space-y-1">
                <span className={labelText}>Description</span>
                <Input
                  className={tap}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </label>
            )}
          </form.Field>
          <MetadataList form={form} />
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <form.Field name="enabled">
              {(field) => (
                <label className={checkboxLabel}>
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={field.state.value}
                    onChange={(e) => field.handleChange(e.target.checked)}
                  />
                  Enabled
                </label>
              )}
            </form.Field>
            <form.Field name="trackEvents">
              {(field) => (
                <label className={checkboxLabel}>
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={field.state.value}
                    onChange={(e) => field.handleChange(e.target.checked)}
                  />
                  Track events
                </label>
              )}
            </form.Field>
            <form.Field name="version">
              {(field) => (
                <label className="flex items-center gap-2">
                  <span className={labelText}>Version</span>
                  <Input
                    className={cn(tap, 'w-32')}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </label>
              )}
            </form.Field>
          </div>
        </fieldset>

        <fieldset className={sectionClass}>
          <legend className="px-1 font-semibold">Variations</legend>
          <form.Field name="type">
            {(field) => (
              <label className="block space-y-1">
                <span className={labelText}>Type</span>
                <select
                  className={selectClass}
                  value={field.state.value}
                  onChange={(e) => {
                    // Narrows the select's string to FlagType without a cast.
                    const next = flagTypes.find((t) => t === e.target.value)
                    if (next === undefined) return
                    field.handleChange(next)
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
                      {(sub) => {
                        const duplicate =
                          formIssues(sub.form.state)[sub.name]?.[0]?.message ===
                          DUPLICATE_NAME
                        const { aria, error } = fieldError(sub, duplicate)
                        return (
                          <div className="min-w-0 flex-1 space-y-1">
                            <Input
                              {...aria}
                              aria-label={`Variation ${i + 1} name`}
                              className={tap}
                              placeholder="Name"
                              value={sub.state.value}
                              onChange={(e) => sub.handleChange(e.target.value)}
                            />
                            {error}
                          </div>
                        )
                      }}
                    </form.Field>
                    <form.Field name={`variations[${i}].value`}>
                      {(sub) => {
                        const { aria, error } = fieldError(sub)
                        return (
                          <div className="min-w-0 flex-1 space-y-1">
                            {type === 'boolean' ? (
                              <select
                                {...aria}
                                aria-label={`Variation ${i + 1} value`}
                                className={selectClass}
                                value={sub.state.value}
                                onChange={(e) =>
                                  sub.handleChange(e.target.value)
                                }
                              >
                                <option value="">Choose a value</option>
                                <option value="true">true</option>
                                <option value="false">false</option>
                              </select>
                            ) : type === 'json' ? (
                              <textarea
                                {...aria}
                                aria-label={`Variation ${i + 1} value`}
                                className="block min-h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 font-mono text-base aria-invalid:border-destructive sm:text-sm"
                                placeholder='{ "color": "red" }'
                                spellCheck={false}
                                value={sub.state.value}
                                onChange={(e) =>
                                  sub.handleChange(e.target.value)
                                }
                              />
                            ) : (
                              <Input
                                {...aria}
                                aria-label={`Variation ${i + 1} value`}
                                className={tap}
                                placeholder="Value"
                                type={type === 'number' ? 'number' : 'text'}
                                step="any"
                                value={sub.state.value}
                                onChange={(e) =>
                                  sub.handleChange(e.target.value)
                                }
                              />
                            )}
                            {error}
                          </div>
                        )
                      }}
                    </form.Field>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className={tap}
                      aria-label={`Remove variation ${i + 1}`}
                      onClick={() => field.removeValue(i)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                {fieldError(field).error}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={tap}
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
          <ServeFields form={form} name="defaultRule" />
        </fieldset>
      </form>

      <section className="min-w-0 space-y-2 lg:sticky lg:top-4">
        <div
          className={cn(
            'flex flex-wrap items-center gap-x-3 gap-y-2',
            focusRing,
          )}
        >
          <h2 className="mr-auto font-semibold">JSON preview</h2>
          {/* A problem is a field with an error, touched or not, so the count equals the number
              of messages a submit reveals. */}
          <form.Subscribe
            selector={(state) => Object.keys(formIssues(state)).length}
          >
            {(problems) => (
              <>
                <p
                  role="status"
                  className={cn(
                    'text-sm',
                    problems
                      ? 'font-medium text-destructive'
                      : 'text-muted-foreground',
                  )}
                >
                  {problems === 0
                    ? 'No problems'
                    : `${problems} problem${problems === 1 ? '' : 's'}: preview shows the last valid flag`}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={tap}
                  // Off while there are problems: the preview then shows an older flag than the form.
                  disabled={problems > 0}
                  onClick={() => {
                    const text = outputText(form.state.values)
                    if (text !== undefined) download(text)
                  }}
                >
                  Download
                </Button>
                {problems > 0 && (
                  <Button
                    type="submit"
                    form={formId}
                    variant="outline"
                    size="sm"
                    className={tap}
                  >
                    Show problems
                  </Button>
                )}
              </>
            )}
          </form.Subscribe>
        </div>
        {/* Monaco takes focus on a hidden element inside it, so the frame shows keyboard focus. */}
        <div className="h-96 overflow-hidden rounded-lg border border-border has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground lg:h-[32rem]">
          <JsonPreview form={form} />
        </div>
      </section>
    </div>
  )
}
