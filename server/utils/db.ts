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
  }
  return db
}

export type TodoRow = { id: number; text: string; done: number }

export function toTodo(r: TodoRow) {
  return { id: r.id, text: r.text, done: !!r.done }
}
