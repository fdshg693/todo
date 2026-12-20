import type { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes } from 'node:crypto'
import { hashPassword, verifyPassword } from './password.ts'

export type Role = 'admin' | 'user'
export type User = { id: number; username: string; role: Role }

export const SESSION_TTL_SECONDS = 60 * 60 * 8

const maxAttempts = () => Number(process.env.LOGIN_MAX_ATTEMPTS) || 5

// Verified against for unknown usernames so that response time does not reveal them.
const dummyHash = hashPassword(randomBytes(16).toString('hex'))

export async function createUser(db: DatabaseSync, username: unknown, password: unknown, role: Role = 'user'): Promise<User> {
  if (typeof username !== 'string' || !/^[A-Za-z0-9_.-]{1,32}$/.test(username)) {
    throw new RangeError('username must be 1-32 characters of A-Z a-z 0-9 _ . -')
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw new RangeError('password must be 8-128 characters')
  }
  const hash = await hashPassword(password)
  const r = db.prepare('INSERT OR IGNORE INTO users (username, password_hash, role) VALUES (?, ?, ?)').run(username, hash, role)
  if (!r.changes) throw new RangeError('username already exists')
  return { id: Number(r.lastInsertRowid), username, role }
}

export type LoginResult = { ok: true; user: User } | { ok: false; reason: 'invalid' | 'locked' }

export async function authenticate(db: DatabaseSync, username: string, password: string): Promise<LoginResult> {
  const row = db.prepare('SELECT id, username, role, password_hash FROM users WHERE username = ?').get(username) as
    | (User & { password_hash: string })
    | undefined
  if (!row) {
    await verifyPassword(password, await dummyHash)
    return { ok: false, reason: 'invalid' }
  }

  // Count the attempt before verifying, so that parallel requests cannot exceed the limit.
  const max = maxAttempts()
  const attempt = db.prepare(
    'UPDATE users SET failed_attempts = failed_attempts + 1 WHERE id = ? AND locked = 0 AND failed_attempts < ? RETURNING failed_attempts',
  ).get(row.id, max) as { failed_attempts: number } | undefined
  const lock = () => db.prepare('UPDATE users SET locked = 1 WHERE id = ?').run(row.id)
  if (!attempt) {
    lock()
    return { ok: false, reason: 'locked' }
  }

  if (!(await verifyPassword(password, row.password_hash))) {
    if (attempt.failed_attempts < max) return { ok: false, reason: 'invalid' }
    lock()
    return { ok: false, reason: 'locked' }
  }

  const reset = db.prepare('UPDATE users SET failed_attempts = 0 WHERE id = ? AND locked = 0').run(row.id)
  if (!reset.changes) return { ok: false, reason: 'locked' }
  return { ok: true, user: { id: row.id, username: row.username, role: row.role } }
}

export function unlockUser(db: DatabaseSync, where: { id: number } | { username: string }): boolean {
  const [column, value] = 'id' in where ? ['id', where.id] : ['username', where.username]
  return !!db.prepare(`UPDATE users SET locked = 0, failed_attempts = 0 WHERE ${column} = ?`).run(value).changes
}

export function listUsers(db: DatabaseSync) {
  const rows = db.prepare('SELECT id, username, role, locked, failed_attempts FROM users ORDER BY id').all() as
    (User & { locked: number; failed_attempts: number })[]
  return rows.map((r) => ({ id: r.id, username: r.username, role: r.role, locked: !!r.locked, failedAttempts: r.failed_attempts }))
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

export function createSession(db: DatabaseSync, userId: number): string {
  const token = randomBytes(32).toString('hex')
  const now = Date.now()
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now)
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .run(hashToken(token), userId, now + SESSION_TTL_SECONDS * 1000)
  return token
}

export function findSessionUser(db: DatabaseSync, token: string): User | undefined {
  const row = db.prepare(
    'SELECT u.id, u.username, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?',
  ).get(hashToken(token), Date.now()) as User | undefined
  return row && { id: row.id, username: row.username, role: row.role }
}

export function deleteSession(db: DatabaseSync, token: string) {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token))
}
