// @vitest-environment jsdom
import { useForm } from '@tanstack/react-form'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { z } from 'zod'
import { newCondition, newGroup } from '../logic/factories'
import { groupSchema } from '../schema/group'
import type { Group } from '../schema/group'
import { RuleGroup } from './rule-group'

const condition = (attribute: string) => ({ ...newCondition(), attribute })

// The form's value type holds the tree as `unknown`: a typed form whose values contain the
// recursive Group fails TS2589 on every Field/getFieldMeta call (see rule-group.tsx).
const useGroupForm = (group: Group) =>
  useForm({
    defaultValues: { group: group as unknown },
    validators: { onChange: z.object({ group: groupSchema }) },
  })

let form: ReturnType<typeof useGroupForm>

function Harness({ group }: { group: Group }) {
  form = useGroupForm(group)
  return <RuleGroup form={form} name="group" />
}

test('a group three levels deep renders, adds/removes members, and reports an empty group at its path', () => {
  // country and (role and (group)): the third group sits at group.members[1].members[1]
  const tree = newGroup([
    condition('country'),
    newGroup([condition('role'), newGroup([condition('group')])]),
  ])
  render(<Harness group={tree} />)

  const groups = () => screen.getAllByRole('group')
  expect(groups()).toHaveLength(3)
  const deepest = groups()[2]
  const attributes = () => within(deepest).getAllByLabelText('Attribute')
  expect(
    attributes().map((input) => (input as HTMLInputElement).value),
  ).toEqual(['group'])

  fireEvent.click(
    within(deepest).getByRole('button', { name: 'Add condition' }),
  )
  expect(attributes()).toHaveLength(2)

  fireEvent.click(within(deepest).getByRole('button', { name: 'Add group' }))
  expect(groups()).toHaveLength(4)
  fireEvent.click(
    within(groups()[3]).getByRole('button', { name: 'Remove group' }),
  )
  expect(groups()).toHaveLength(3)

  const removeButtons = within(deepest).getAllByRole('button', {
    name: 'Remove condition',
  })
  removeButtons.forEach((button) => fireEvent.click(button))
  expect(within(deepest).queryAllByLabelText('Attribute')).toHaveLength(0)

  const alert = screen.getByRole('alert')
  expect(alert.textContent).toBe('Add a condition or a group')
  expect(deepest.contains(alert)).toBe(true)
  expect(
    form.getFieldMeta('group.members[1].members[1].members')?.errors[0]
      ?.message,
  ).toBe('Add a condition or a group')
})
