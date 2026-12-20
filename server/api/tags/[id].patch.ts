export default defineEventHandler(async (event) => {
  const user = requireUser(event)
  const id = Number(getRouterParam(event, 'id'))
  const body = await readBody<{ name?: unknown }>(event)
  let tag
  try {
    tag = renameTag(useDb(), user.id, id, body?.name)
  } catch (e) {
    if (e instanceof RangeError) throw createError({ statusCode: 400, message: e.message })
    throw e
  }
  if (!tag) throw createError({ statusCode: 404, statusMessage: 'not found' })
  return tag
})
