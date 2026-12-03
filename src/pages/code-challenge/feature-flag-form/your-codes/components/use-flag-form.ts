import { useForm } from '@tanstack/react-form'
import type { StandardSchemaV1 } from '@tanstack/react-form'
import { useState } from 'react'
import { sampleFlag } from '../logic/factories'
import { flagSchema } from '../schema/flag'
import type { Flag, Rule } from '../schema/flag'

// The form's value type holds each rule's group tree as `unknown`: a typed form whose values
// contain the recursive Group fails TS2589 on every Field (see rule-group.tsx). The values are
// still a real Flag at runtime, and the form-level Zod schema below validates the whole tree.
export type FlagValues = Omit<Flag, 'rules'> & {
  rules: Array<Omit<Rule, 'group'> & { group: unknown }>
}

// The form gets only the schema's Standard Schema interface, which is all TanStack calls:
// - in dev, TanStack's devtools JSON.stringify the form's options, and the recursive Zod schema
//   object is circular (the dev server crashed on this page);
// - typed against FlagValues, because TanStack derives each field's error type from it and the
//   real Flag type there fails TS2589 on any rule field's errors.
const formSchema: StandardSchemaV1<FlagValues> = {
  '~standard': flagSchema['~standard'],
}

// useState keeps the sample's random ids stable across renders.
export function useFlagForm() {
  const [defaultValues] = useState<FlagValues>(sampleFlag)
  return useForm({ defaultValues, validators: { onChange: formSchema } })
}

export type FlagForm = ReturnType<typeof useFlagForm>

// Where a serve lives in the form: each rule's, and the default rule's.
export type ServeName = 'defaultRule' | `rules[${number}].serve`
