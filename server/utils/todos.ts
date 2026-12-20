import type { DatabaseSync } from 'node:sqlite'
import { STATUSES, type Status } from '../../app/utils/status.ts'

// Todos are shared by all users, so titles are unique across everyone.
// remind_at is in epoch milliseconds.
export type TodoRow = { id: number; title: string; body: string; status: Status; remind_at: number | null }

export class DuplicateTitleError extends Error {
  constructor() {
    super('同じタイトルの TODO がすでにあります。')
  }
}

export function toTodo(r: TodoRow) {
  const remindAt = r.remind_at === null ? null : new Date(r.remind_at).toISOString()
  return { id: r.id, title: r.title, body: r.body, status: r.status, remindAt }
}

function normalizeTitle(title: unknown): string {
  const trimmed = typeof title === 'string' ? title.trim() : ''
  if (!trimmed) throw new RangeError('タイトルを入力してください。')
  return trimmed
}

function normalizeBody(body: unknown): string {
  if (typeof body !== 'string') throw new RangeError('body must be a string')
  return body.trim()
}

function normalizeStatus(status: unknown): Status {
  if (!STATUSES.includes(status as Status)) throw new RangeError('status is invalid')
  return status as Status
}

// A time zone is required so that the server's zone never changes the meaning.
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/

/** null means no reminder. */
function normalizeRemindAt(remindAt: unknown): number | null {
  if (remindAt === null) return null
  const time = typeof remindAt === 'string' && DATE_TIME.test(remindAt) ? Date.parse(remindAt) : NaN
  if (Number.isNaN(time)) throw new RangeError('リマインド時刻が正しくありません。')
  return time
}

function assertTitleFree(db: DatabaseSync, title: string, exceptId = 0) {
  if (db.prepare('SELECT 1 FROM todos WHERE title = ? AND id <> ?').get(title, exceptId)) throw new DuplicateTitleError()
}

export function createTodo(db: DatabaseSync, input: { title?: unknown; body?: unknown; status?: unknown; remindAt?: unknown }) {
  const title = normalizeTitle(input.title)
  const body = input.body === undefined ? '' : normalizeBody(input.body)
  const status = input.status === undefined ? 'not_started' : normalizeStatus(input.status)
  const remind_at = input.remindAt === undefined ? null : normalizeRemindAt(input.remindAt)
  assertTitleFree(db, title)
  const r = db.prepare('INSERT INTO todos (title, body, status, remind_at) VALUES (?, ?, ?, ?)').run(title, body, status, remind_at)
  return toTodo({ id: Number(r.lastInsertRowid), title, body, status, remind_at })
}

/** Changes only the given fields. Returns undefined when the todo does not exist. */
export function updateTodo(db: DatabaseSync, id: number, input: { title?: unknown; body?: unknown; status?: unknown; remindAt?: unknown }) {
  const row = db.prepare('SELECT * FROM todos WHERE id = ?').get(id) as TodoRow | undefined
  if (!row) return undefined
  const title = input.title === undefined ? row.title : normalizeTitle(input.title)
  const body = input.body === undefined ? row.body : normalizeBody(input.body)
  const status = input.status === undefined ? row.status : normalizeStatus(input.status)
  const remind_at = input.remindAt === undefined ? row.remind_at : normalizeRemindAt(input.remindAt)
  assertTitleFree(db, title, id)
  db.prepare('UPDATE todos SET title = ?, body = ?, status = ?, remind_at = ? WHERE id = ?').run(title, body, status, remind_at, id)
  return toTodo({ id, title, body, status, remind_at })
}
