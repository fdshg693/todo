import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.TODO_DB_PATH = join(mkdtempSync(join(tmpdir(), 'todo-')), 'test.sqlite')
const { useDb } = await import('../server/utils/db.ts')
const { authenticate, createUser, unlockUser } = await import('../server/utils/accounts.ts')
const db = useDb()
const PASSWORD = 'correct-password'

async function fail(name: string, times: number) {
  const reasons: string[] = []
  for (let i = 0; i < times; i++) {
    const r = await authenticate(db, name, 'wrong-password')
    reasons.push(r.ok ? 'ok' : r.reason)
  }
  return reasons
}

test('locks on the 5th failure and only unlock restores access', async () => {
  await createUser(db, 'alice', PASSWORD)
  assert.deepEqual(await fail('alice', 5), ['invalid', 'invalid', 'invalid', 'invalid', 'locked'])
  assert.deepEqual(await authenticate(db, 'alice', PASSWORD), { ok: false, reason: 'locked' })
  assert.equal(unlockUser(db, { username: 'alice' }), true)
  assert.equal((await authenticate(db, 'alice', PASSWORD)).ok, true)
})

test('a successful login resets the failure count', async () => {
  await createUser(db, 'bob', PASSWORD)
  await fail('bob', 4)
  assert.equal((await authenticate(db, 'bob', PASSWORD)).ok, true)
  assert.deepEqual(await fail('bob', 4), ['invalid', 'invalid', 'invalid', 'invalid'])
})

test('parallel guesses cannot exceed the limit', async () => {
  await createUser(db, 'carol', PASSWORD)
  const guesses = [...Array(20).fill('wrong-password'), PASSWORD]
  const results = await Promise.all(guesses.map((p) => authenticate(db, 'carol', p)))
  assert.equal(results.some((r) => r.ok), false)
})

test('rejects unknown users, duplicates and short passwords', async () => {
  assert.deepEqual(await authenticate(db, 'nobody', PASSWORD), { ok: false, reason: 'invalid' })
  await createUser(db, 'dave', PASSWORD)
  await assert.rejects(createUser(db, 'dave', PASSWORD), RangeError)
  await assert.rejects(createUser(db, 'erin', 'short'), RangeError)
})
