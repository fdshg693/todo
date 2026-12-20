import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

let db: DatabaseSync | undefined

// Todos used to have only `text`. It becomes the title; repeated titles get " (2)", " (3)", ...
// They also used to have only a `done` flag, which becomes the status.
function migrateTodos(db: DatabaseSync) {
  db.exec('BEGIN IMMEDIATE')
  try {
    if (db.prepare("SELECT 1 FROM pragma_table_info('todos') WHERE name = 'text'").get()) {
      db.exec('ALTER TABLE todos RENAME COLUMN text TO title')
      db.exec("ALTER TABLE todos ADD COLUMN body TEXT NOT NULL DEFAULT ''")
      const rows = db.prepare('SELECT id, title FROM todos ORDER BY id').all() as { id: number; title: string }[]
      const taken = new Set(rows.map((r) => r.title))
      const seen = new Set<string>()
      for (const { id, title } of rows) {
        if (!seen.has(title)) {
          seen.add(title)
          continue
        }
        let n = 2
        while (taken.has(`${title} (${n})`)) n++
        taken.add(`${title} (${n})`)
        db.prepare('UPDATE todos SET title = ? WHERE id = ?').run(`${title} (${n})`, id)
      }
    }
    if (db.prepare("SELECT 1 FROM pragma_table_info('todos') WHERE name = 'done'").get()) {
      db.exec("ALTER TABLE todos ADD COLUMN status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'done'))")
      db.exec('ALTER TABLE todos ADD COLUMN remind_at INTEGER')
      db.exec("UPDATE todos SET status = 'done' WHERE done = 1")
      db.exec('ALTER TABLE todos DROP COLUMN done')
    }
    db.exec('CREATE UNIQUE INDEX IF NOT EXISTS todos_title ON todos (title)')
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}

export function useDb(): DatabaseSync {
  if (!db) {
    const file = process.env.TODO_DB_PATH || '.data/todo.sqlite'
    mkdirSync(dirname(file), { recursive: true })
    db = new DatabaseSync(file)
    db.exec(`CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'done')),
      remind_at INTEGER
    )`)
    // The admin CLI may write while the server is running.
    db.exec('PRAGMA busy_timeout = 5000')
    migrateTodos(db)
    db.exec(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      locked INTEGER NOT NULL DEFAULT 0
    )`)
    db.exec(`CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    )`)
    db.exec(`CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      UNIQUE (user_id, name)
    )`)
    db.exec(`CREATE TABLE IF NOT EXISTS todo_tags (
      todo_id INTEGER NOT NULL REFERENCES todos(id) ON DELETE CASCADE,
      tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
      PRIMARY KEY (todo_id, tag_id)
    )`)
  }
  return db
}
