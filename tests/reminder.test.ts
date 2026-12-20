import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isOverdue, SNOOZE_MS, takeNotifications } from '../app/utils/reminder.ts'
import { fromLocalInput, toLocalInput } from '../app/utils/datetime.ts'

const now = Date.parse('2026-12-21T12:00:00Z')
const at = (offset: number) => new Date(now + offset).toISOString()
const todo = (id: number, remindAt: string | null, status: 'not_started' | 'in_progress' | 'done' = 'not_started') =>
  ({ id, remindAt, status })

test('a todo is overdue from its reminder time until it is done', () => {
  assert.equal(isOverdue(todo(1, at(0)), now), true)
  assert.equal(isOverdue(todo(1, at(-1000), 'in_progress'), now), true)
  assert.equal(isOverdue(todo(1, at(1000)), now), false)
  assert.equal(isOverdue(todo(1, at(-1000), 'done'), now), false)
  assert.equal(isOverdue(todo(1, null), now), false)
})

test('all overdue todos are notified together, then again after 30 minutes', () => {
  const todos = [todo(1, at(-1000)), todo(2, at(0)), todo(3, at(1000))]
  const first = takeNotifications(todos, {}, now)
  assert.deepEqual(first.ids, [1, 2])
  const soon = takeNotifications(todos, first.notified, now + SNOOZE_MS - 1)
  assert.deepEqual(soon.ids, [3])
  assert.deepEqual(takeNotifications(todos, soon.notified, now + SNOOZE_MS).ids, [1, 2])
})

test('a changed reminder time or a reopened todo is notified without waiting', () => {
  const first = takeNotifications([todo(1, at(-2000))], {}, now)
  assert.deepEqual(takeNotifications([todo(1, at(-1000))], first.notified, now + 1).ids, [1])
  const done = takeNotifications([todo(1, at(-2000), 'done')], first.notified, now + 1)
  assert.deepEqual(done.notified, {})
  assert.deepEqual(takeNotifications([todo(1, at(-2000))], done.notified, now + 2).ids, [1])
})

test('the local input value converts back to the same time', () => {
  const iso = '2026-12-21T09:30:00.000Z'
  assert.equal(fromLocalInput(toLocalInput(iso)), iso)
  assert.equal(fromLocalInput(''), null)
  assert.equal(toLocalInput(null), '')
})
