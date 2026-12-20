import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.TODO_DB_PATH = join(mkdtempSync(join(tmpdir(), 'todo-')), 'test.sqlite')
const { useDb } = await import('../server/utils/db.ts')
const { createUser } = await import('../server/utils/accounts.ts')
const { attachTag, createTag, deleteTag, detachTag, listTags, renameTag, tagIdsByTodo } = await import('../server/utils/tags.ts')
const db = useDb()
const alice = (await createUser(db, 'alice', 'correct-password')).id
const bob = (await createUser(db, 'bob', 'correct-password')).id
let todoCount = 0
const addTodo = () => Number(db.prepare('INSERT INTO todos (title) VALUES (?)').run(`task ${++todoCount}`).lastInsertRowid)

test('tag names are validated and unique per user only', () => {
  const tag = createTag(db, alice, ' work ')
  assert.equal(tag.name, 'work')
  assert.throws(() => createTag(db, alice, 'work'), RangeError)
  assert.throws(() => createTag(db, alice, '  '), RangeError)
  assert.throws(() => createTag(db, alice, 'x'.repeat(33)), RangeError)
  assert.equal(createTag(db, bob, 'work').name, 'work')
  assert.equal(renameTag(db, alice, tag.id, 'work')?.name, 'work')
})

test('a user cannot see or change another user\'s tags', () => {
  const todo = addTodo()
  const secret = createTag(db, alice, 'secret')
  assert.equal(attachTag(db, alice, todo, secret.id), true)
  assert.equal(listTags(db, bob).some((t) => t.id === secret.id), false)
  assert.equal(tagIdsByTodo(db, bob).has(todo), false)
  assert.equal(attachTag(db, bob, todo, secret.id), false)
  assert.equal(detachTag(db, bob, todo, secret.id), false)
  assert.equal(renameTag(db, bob, secret.id, 'stolen'), undefined)
  assert.equal(deleteTag(db, bob, secret.id), false)
  assert.deepEqual(tagIdsByTodo(db, alice).get(todo), [secret.id])
})

test('a todo takes several tags, and deleting a tag or todo removes the links', () => {
  const todo = addTodo()
  const a = createTag(db, alice, 'a')
  const b = createTag(db, alice, 'b')
  attachTag(db, alice, todo, b.id)
  attachTag(db, alice, todo, a.id)
  attachTag(db, alice, todo, a.id)
  assert.deepEqual(tagIdsByTodo(db, alice).get(todo), [a.id, b.id])
  deleteTag(db, alice, a.id)
  assert.deepEqual(tagIdsByTodo(db, alice).get(todo), [b.id])
  db.prepare('DELETE FROM todos WHERE id = ?').run(todo)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM todo_tags WHERE todo_id = ?').get(todo)!.n, 0)
  assert.equal(attachTag(db, alice, todo, b.id), false)
})
