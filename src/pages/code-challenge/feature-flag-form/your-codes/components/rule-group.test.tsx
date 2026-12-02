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
  return <RuleGroup form={form} name="group" label="Group 1" />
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
  const attributes = () =>
    within(deepest).getAllByLabelText(/^Group 1\.1\.1 condition \d attribute$/)
  expect(
    attributes().map((input) => (input as HTMLInputElement).value),
  ).toEqual(['group'])

  const click = (name: string) =>
    fireEvent.click(screen.getByRole('button', { name }))
  click('Add condition to Group 1.1.1')
  expect(attributes()).toHaveLength(2)

  click('Add group to Group 1.1.1')
  expect(groups()).toHaveLength(4)
  click('Remove Group 1.1.1.1')
  expect(groups()).toHaveLength(3)

  const removeButtons = within(deepest).getAllByRole('button', {
    name: /^Remove Group 1\.1\.1 condition/,
  })
  removeButtons.forEach((button) => fireEvent.click(button))
  expect(within(deepest).queryAllByLabelText(/attribute$/)).toHaveLength(0)

  // The error sits inside the empty group and is linked to it, so a screen reader reads it with
  // the group's name.
  const error = within(deepest).getByText('Add a condition or a group')
  expect(deepest.getAttribute('aria-describedby')).toBe(error.id)
  expect(
    form.getFieldMeta('group.members[1].members[1].members')?.errors[0]
      ?.message,
  ).toBe('Add a condition or a group')
})
