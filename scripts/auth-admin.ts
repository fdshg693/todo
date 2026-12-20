import { useDb } from '../server/utils/db.ts'
import { createUser, unlockUser } from '../server/utils/accounts.ts'

const [command, username] = process.argv.slice(2)

if (command === 'create' && username) {
  await createUser(useDb(), username, process.env.ADMIN_PASSWORD, 'admin')
  console.log(`admin "${username}" created`)
} else if (command === 'unlock' && username) {
  if (unlockUser(useDb(), { username })) {
    console.log(`"${username}" unlocked`)
  } else {
    console.error(`user "${username}" not found`)
    process.exitCode = 1
  }
} else {
  console.error('usage: auth-admin create <username>  (password from ADMIN_PASSWORD)\n       auth-admin unlock <username>')
  process.exitCode = 1
}
