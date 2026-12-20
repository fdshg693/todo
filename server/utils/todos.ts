import type { DatabaseSync } from 'node:sqlite'

// Todos are shared by all users, so titles are unique across everyone.
export type TodoRow = { id: number; title: string; body: string; done: number }

export class DuplicateTitleError extends Error {
  constructor() {
    super('同じタイトルの TODO がすでにあります。')
  }
}

export function toTodo(r: TodoRow) {
  return { id: r.id, title: r.title, body: r.body, done: !!r.done }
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

function assertTitleFree(db: DatabaseSync, title: string, exceptId = 0) {
  if (db.prepare('SELECT 1 FROM todos WHERE title = ? AND id <> ?').get(title, exceptId)) throw new DuplicateTitleError()
}

export function createTodo(db: DatabaseSync, input: { title?: unknown; body?: unknown }) {
  const title = normalizeTitle(input.title)
  const body = input.body === undefined ? '' : normalizeBody(input.body)
  assertTitleFree(db, title)
  const r = db.prepare('INSERT INTO todos (title, body) VALUES (?, ?)').run(title, body)
  return toTodo({ id: Number(r.lastInsertRowid), title, body, done: 0 })
}

/** Changes only the given fields. Returns undefined when the todo does not exist. */
export function updateTodo(db: DatabaseSync, id: number, input: { title?: unknown; body?: unknown; done?: unknown }) {
  const row = db.prepare('SELECT * FROM todos WHERE id = ?').get(id) as TodoRow | undefined
  if (!row) return undefined
  const title = input.title === undefined ? row.title : normalizeTitle(input.title)
  const body = input.body === undefined ? row.body : normalizeBody(input.body)
  if (input.done !== undefined && typeof input.done !== 'boolean') throw new RangeError('done must be boolean')
  const done = input.done === undefined ? row.done : Number(input.done)
  assertTitleFree(db, title, id)
  db.prepare('UPDATE todos SET title = ?, body = ?, done = ? WHERE id = ?').run(title, body, done, id)
  return toTodo({ id, title, body, done })
}
