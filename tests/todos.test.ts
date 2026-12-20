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
  assert.equal(updateTodo(db, a.id, { title: 'alpha', done: true })?.done, true)
  assert.throws(() => db.prepare('INSERT INTO todos (title) VALUES (?)').run('alpha'))
})

test('updating changes only the given fields', () => {
  const todo = createTodo(db, { title: 'keep', body: 'old' })
  assert.deepEqual(updateTodo(db, todo.id, { body: '' }), { id: todo.id, title: 'keep', body: '', done: false })
  assert.equal(updateTodo(db, 9999, { title: 'none' }), undefined)
})

test('titles are searched by partial match, ignoring case', () => {
  assert.equal(titleMatches('Buy Milk', 'mil'), true)
  assert.equal(titleMatches('牛乳を買う', '乳を'), true)
  assert.equal(titleMatches('Buy Milk', ''), true)
  assert.equal(titleMatches('Buy Milk', 'bread'), false)
})
