import type { H3Event } from 'h3'
import type { User } from './accounts.ts'

export const SESSION_COOKIE = 'session'

export function requireUser(event: H3Event): User {
  const token = getCookie(event, SESSION_COOKIE)
  const user = token ? findSessionUser(useDb(), token) : undefined
  if (!user) throw createError({ statusCode: 401, statusMessage: 'login required' })
  return user
}

export function requireAdmin(event: H3Event): User {
  const user = requireUser(event)
  if (user.role !== 'admin') throw createError({ statusCode: 403, statusMessage: 'admin only' })
  return user
}
