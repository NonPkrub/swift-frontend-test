type Props = {
  meta: { isTouched: boolean; errors: Array<{ message: string } | undefined> }
  // For fields whose error comes from editing another field (a renamed variation).
  showUntouched?: boolean
}

export function FieldError({ meta, showUntouched = false }: Props) {
  const message = meta.errors[0]?.message
  if (!message || !(meta.isTouched || showUntouched)) return null
  return <p className="text-sm text-destructive">{message}</p>
}
