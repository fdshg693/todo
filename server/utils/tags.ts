import type { DatabaseSync } from 'node:sqlite'

// Tags belong to one user. Todos are shared, so every query here is scoped by userId.
export type Tag = { id: number; name: string }

function normalizeName(name: unknown): string {
  const trimmed = typeof name === 'string' ? name.trim() : ''
  if (!trimmed || trimmed.length > 32) throw new RangeError('tag name must be 1-32 characters')
  return trimmed
}

function assertNameFree(db: DatabaseSync, userId: number, name: string, exceptId = 0) {
  const taken = db.prepare('SELECT 1 FROM tags WHERE user_id = ? AND name = ? AND id <> ?').get(userId, name, exceptId)
  if (taken) throw new RangeError('tag name already exists')
}

export function listTags(db: DatabaseSync, userId: number): Tag[] {
  const rows = db.prepare('SELECT id, name FROM tags WHERE user_id = ? ORDER BY name, id').all(userId) as Tag[]
  return rows.map((r) => ({ id: r.id, name: r.name }))
}

export function createTag(db: DatabaseSync, userId: number, name: unknown): Tag {
  const value = normalizeName(name)
  assertNameFree(db, userId, value)
  const r = db.prepare('INSERT INTO tags (user_id, name) VALUES (?, ?)').run(userId, value)
  return { id: Number(r.lastInsertRowid), name: value }
}

/** Returns undefined when the user has no such tag. */
export function renameTag(db: DatabaseSync, userId: number, id: number, name: unknown): Tag | undefined {
  const value = normalizeName(name)
  assertNameFree(db, userId, value, id)
  const r = db.prepare('UPDATE tags SET name = ? WHERE id = ? AND user_id = ?').run(value, id, userId)
  return r.changes ? { id, name: value } : undefined
}

export function deleteTag(db: DatabaseSync, userId: number, id: number): boolean {
  return !!db.prepare('DELETE FROM tags WHERE id = ? AND user_id = ?').run(id, userId).changes
}

const ownsTag = (db: DatabaseSync, userId: number, tagId: number) =>
  !!db.prepare('SELECT 1 FROM tags WHERE id = ? AND user_id = ?').get(tagId, userId)

/** Returns false when the todo does not exist or the user has no such tag. */
export function attachTag(db: DatabaseSync, userId: number, todoId: number, tagId: number): boolean {
  if (!ownsTag(db, userId, tagId) || !db.prepare('SELECT 1 FROM todos WHERE id = ?').get(todoId)) return false
  db.prepare('INSERT OR IGNORE INTO todo_tags (todo_id, tag_id) VALUES (?, ?)').run(todoId, tagId)
  return true
}

/** Returns false when the user has no such tag. */
export function detachTag(db: DatabaseSync, userId: number, todoId: number, tagId: number): boolean {
  if (!ownsTag(db, userId, tagId)) return false
  db.prepare('DELETE FROM todo_tags WHERE todo_id = ? AND tag_id = ?').run(todoId, tagId)
  return true
}

/** The user's tag ids for each todo that has any. */
export function tagIdsByTodo(db: DatabaseSync, userId: number): Map<number, number[]> {
  const rows = db.prepare(
    'SELECT tt.todo_id, tt.tag_id FROM todo_tags tt JOIN tags t ON t.id = tt.tag_id WHERE t.user_id = ? ORDER BY t.name, t.id',
  ).all(userId) as { todo_id: number; tag_id: number }[]
  const map = new Map<number, number[]>()
  for (const r of rows) map.set(r.todo_id, [...(map.get(r.todo_id) ?? []), r.tag_id])
  return map
}
