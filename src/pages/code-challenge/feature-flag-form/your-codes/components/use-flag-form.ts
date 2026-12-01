import { useForm } from '@tanstack/react-form'
import { useState } from 'react'
import { sampleFlag } from '../logic/factories'
import { flagSchema } from '../schema/flag'
import type { Flag } from '../schema/flag'

// The whole Zod schema validates the form on every change; each issue's path puts its error
// on the matching field. useState keeps the sample's random ids stable across renders.
export function useFlagForm() {
  const [defaultValues] = useState<Flag>(sampleFlag)
  return useForm({ defaultValues, validators: { onChange: flagSchema } })
}

export type FlagForm = ReturnType<typeof useFlagForm>
