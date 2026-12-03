import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { newMetadata } from '../logic/factories'
import { labelText, tap } from './classes'
import { fieldError } from './field-error'
import type { FlagForm } from './use-flag-form'

// Free key/value pairs. The output writes them into `metadata`, after the Description field's
// `description`.
export function MetadataList({ form }: { form: FlagForm }) {
  return (
    <form.Field name="metadata" mode="array">
      {(field) => (
        <fieldset className="min-w-0 space-y-2">
          <legend className={labelText}>Metadata</legend>
          {field.state.value.map((entry, i) => (
            <div key={entry.id} className="flex items-start gap-2">
              <form.Field name={`metadata[${i}].key`}>
                {(sub) => {
                  // Rows start blank, so a key that repeats another was typed: both copies
                  // are touched and show the error, unlike sample variation names.
                  const { aria, error } = fieldError(sub)
                  return (
                    <div className="min-w-0 flex-1 space-y-1">
                      <Input
                        {...aria}
                        aria-label={`Metadata ${i + 1} key`}
                        className={tap}
                        placeholder="Key"
                        value={sub.state.value}
                        onChange={(e) => sub.handleChange(e.target.value)}
                      />
                      {error}
                    </div>
                  )
                }}
              </form.Field>
              <form.Field name={`metadata[${i}].value`}>
                {(sub) => (
                  <div className="min-w-0 flex-1">
                    <Input
                      aria-label={`Metadata ${i + 1} value`}
                      className={tap}
                      placeholder="Value"
                      value={sub.state.value}
                      onChange={(e) => sub.handleChange(e.target.value)}
                    />
                  </div>
                )}
              </form.Field>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className={tap}
                aria-label={`Remove metadata ${i + 1}`}
                onClick={() => field.removeValue(i)}
              >
                Remove
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={tap}
            onClick={() => field.pushValue(newMetadata())}
          >
            Add metadata
          </Button>
        </fieldset>
      )}
    </form.Field>
  )
}
