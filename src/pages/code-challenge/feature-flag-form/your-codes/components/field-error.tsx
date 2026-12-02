type Issues = Partial<Record<string, Array<{ message: string }>>>

// The form validator's latest result, as field name -> issues. TanStack stores a Standard Schema
// form validator's result in this shape (form-core standardSchemaValidator.ts). It is read here
// rather than from each field's own meta, because TanStack clears a field's errors when its
// component unmounts (FieldApi.mount's cleanup), and fields remount when a row moves into a
// removed row's index, or in StrictMode right after mounting.
export const formIssues = (state: { errorMap: { onChange?: unknown } }) =>
  (state.errorMap.onChange ?? {}) as Issues

type Field = {
  name: string
  form: { state: { errorMap: { onChange?: unknown } } }
  state: { meta: { isTouched: boolean } }
}

// When a field's error shows: once the field is touched, and submitting touches every field.
// `showUntouched` is for fields whose error comes from editing another field (a renamed
// variation, a removed member). `aria` goes on the control: it marks it invalid and points at the
// message, so a screen reader reads the error with the control.
export function fieldError(field: Field, showUntouched = false) {
  const message = formIssues(field.form.state)[field.name]?.[0]?.message
  const shown =
    message !== undefined && (field.state.meta.isTouched || showUntouched)
  const id = `${field.name}-error`
  return {
    aria: {
      'aria-invalid': shown || undefined,
      'aria-describedby': shown ? id : undefined,
    },
    error: shown && (
      <p id={id} className="text-sm text-destructive">
        {message}
      </p>
    ),
  }
}
