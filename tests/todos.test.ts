import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

process.env.TODO_DB_PATH = join(mkdtempSync(join(tmpdir(), 'todo-')), 'test.sqlite')

// A database from before titles and bodies, with titles that now collide.
const old = new DatabaseSync(process.env.TODO_DB_PATH)
old.exec('CREATE TABLE todos (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0)')
for (const text of ['milk', 'milk', 'milk (2)', 'milk']) old.prepare('INSERT INTO todos (text) VALUES (?)').run(text)
old.exec('UPDATE todos SET done = 1 WHERE id = 2')
old.close()

const { useDb } = await import('../server/utils/db.ts')
const { createTodo, updateTodo, DuplicateTitleError } = await import('../server/utils/todos.ts')
const { titleMatches } = await import('../app/utils/search.ts')
const db = useDb()

test('old todos keep their text as the title, with duplicates numbered', () => {
  const rows = db.prepare('SELECT title, body FROM todos ORDER BY id').all()
  assert.deepEqual(rows.map((r) => r.title), ['milk', 'milk (3)', 'milk (2)', 'milk (4)'])
  assert.ok(rows.every((r) => r.body === ''))
})

test('old todos get a status from the done flag and no reminder', () => {
  const rows = db.prepare('SELECT status, remind_at FROM todos ORDER BY id').all()
  assert.deepEqual(rows.map((r) => r.status), ['not_started', 'done', 'not_started', 'not_started'])
  assert.ok(rows.every((r) => r.remind_at === null))
})

test('a todo has a trimmed title and an optional body', () => {
  const todo = createTodo(db, { title: ' shop ', body: 'eggs\nbread' })
  assert.equal(todo.title, 'shop')
  assert.equal(todo.body, 'eggs\nbread')
  assert.equal(createTodo(db, { title: 'no body' }).body, '')
  assert.throws(() => createTodo(db, { title: '  ' }), RangeError)
  assert.throws(() => createTodo(db, { title: 'x', body: 1 }), RangeError)
})

test('two todos cannot have the same title', () => {
  const a = createTodo(db, { title: 'alpha' })
  const b = createTodo(db, { title: 'beta' })
  assert.throws(() => createTodo(db, { title: ' alpha ' }), DuplicateTitleError)
  assert.throws(() => updateTodo(db, b.id, { title: 'alpha' }), DuplicateTitleError)
  assert.equal(updateTodo(db, a.id, { title: 'alpha', status: 'done' })?.status, 'done')
  assert.throws(() => db.prepare('INSERT INTO todos (title) VALUES (?)').run('alpha'))
})

test('updating changes only the given fields', () => {
  const todo = createTodo(db, { title: 'keep', body: 'old' })
  assert.deepEqual(updateTodo(db, todo.id, { body: '' }), { id: todo.id, title: 'keep', body: '', status: 'not_started', remindAt: null })
  assert.equal(updateTodo(db, 9999, { title: 'none' }), undefined)
})

test('a todo has one of three statuses', () => {
  const todo = createTodo(db, { title: 'progress' })
  assert.equal(todo.status, 'not_started')
  assert.equal(updateTodo(db, todo.id, { status: 'in_progress' })?.status, 'in_progress')
  assert.throws(() => updateTodo(db, todo.id, { status: 'paused' }), RangeError)
  assert.throws(() => createTodo(db, { title: 'bad status', status: null }), RangeError)
})

test('a reminder time can be set, kept and cleared', () => {
  const todo = createTodo(db, { title: 'remind', remindAt: '2026-12-21T18:00:00+09:00' })
  assert.equal(todo.remindAt, '2026-12-21T09:00:00.000Z')
  assert.equal(updateTodo(db, todo.id, { body: 'x' })?.remindAt, todo.remindAt)
  assert.equal(updateTodo(db, todo.id, { remindAt: null })?.remindAt, null)
  for (const remindAt of ['2026-12-21T18:00', 'tomorrow', '', 0]) {
    assert.throws(() => updateTodo(db, todo.id, { remindAt }), RangeError)
  }
})

test('titles are searched by partial match, ignoring case', () => {
  assert.equal(titleMatches('Buy Milk', 'mil'), true)
  assert.equal(titleMatches('牛乳を買う', '乳を'), true)
  assert.equal(titleMatches('Buy Milk', ''), true)
  assert.equal(titleMatches('Buy Milk', 'bread'), false)
})
