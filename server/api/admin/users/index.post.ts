export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody<{ username?: unknown; password?: unknown }>(event)
  try {
    const user = await createUser(useDb(), body?.username, body?.password)
    setResponseStatus(event, 201)
    return user
  } catch (e) {
    if (e instanceof RangeError) throw createError({ statusCode: 400, message: e.message })
    throw e
  }
})
