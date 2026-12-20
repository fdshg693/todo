import type { Status } from './status.ts'

export const SNOOZE_MS = 30 * 60 * 1000

type Remindable = { id: number; status: Status; remindAt: string | null }

/** When each todo was last notified, and for which reminder time. */
export type Notified = Record<string, { remindAt: string; at: number }>

/** The reminder time has come and the todo is not done. */
export function isOverdue(todo: Remindable, now: number): boolean {
  return todo.status !== 'done' && todo.remindAt !== null && Date.parse(todo.remindAt) <= now
}

/**
 * Picks the todos to notify now: overdue ones not notified within the last 30 minutes.
 * The returned record forgets todos that are no longer overdue, and a changed reminder time counts as new.
 */
export function takeNotifications(todos: Remindable[], notified: Notified, now: number) {
  const ids: number[] = []
  const next: Notified = {}
  for (const todo of todos) {
    if (!isOverdue(todo, now)) continue
    const remindAt = todo.remindAt!
    const last = notified[todo.id]
    if (last && last.remindAt === remindAt && now - last.at < SNOOZE_MS) {
      next[todo.id] = last
      continue
    }
    next[todo.id] = { remindAt, at: now }
    ids.push(todo.id)
  }
  return { ids, notified: next }
}
