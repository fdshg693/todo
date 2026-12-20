export default defineEventHandler(async (event) => {
  const body = await readBody<{ username?: unknown; password?: unknown }>(event)
  const username = body?.username
  const password = body?.password
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password || password.length > 128) {
    throw createError({ statusCode: 400, statusMessage: 'username and password are required' })
  }
  const result = await authenticate(useDb(), username, password)
  if (!result.ok) {
    throw result.reason === 'locked'
      ? createError({ statusCode: 423, statusMessage: 'account locked' })
      : createError({ statusCode: 401, statusMessage: 'invalid credentials' })
  }
  setCookie(event, SESSION_COOKIE, createSession(useDb(), result.user.id), {
    httpOnly: true,
    sameSite: 'lax',
    secure: !import.meta.dev,
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  })
  return result.user
})
