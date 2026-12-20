export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const body = await readBody<{ name?: unknown }>(event)
  try {
    const tag = createTag(useDb(), user.id, body?.name)
    setResponseStatus(event, 201)
    return tag
  } catch (e) {
    if (e instanceof RangeError) throw createError({ statusCode: 400, message: e.message })
    throw e
  }
})
