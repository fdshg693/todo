export default defineEventHandler((event) => {
  const user = requireUser(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!deleteTag(useDb(), user.id, id)) throw createError({ statusCode: 404, statusMessage: 'not found' })
  setResponseStatus(event, 204)
  return null
})
