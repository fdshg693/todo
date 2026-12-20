import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

let db: DatabaseSync | undefined

export function useDb(): DatabaseSync {
  if (!db) {
    const file = process.env.TODO_DB_PATH || '.data/todo.sqlite'
    mkdirSync(dirname(file), { recursive: true })
    db = new DatabaseSync(file)
    db.exec(`CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL,
      done INTEGER NOT NULL DEFAULT 0
    )`)
    // The admin CLI may write while the server is running.
    db.exec('PRAGMA busy_timeout = 5000')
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
  }
  return db
}

export type TodoRow = { id: number; text: string; done: number }

export function toTodo(r: TodoRow) {
  return { id: r.id, text: r.text, done: !!r.done }
}
