export default defineEventHandler((event) => {
  const user = requireUser(event)
  const todoId = Number(getRouterParam(event, 'id'))
  const tagId = Number(getRouterParam(event, 'tagId'))
  if (!detachTag(useDb(), user.id, todoId, tagId)) throw createError({ statusCode: 404, statusMessage: 'not found' })
  setResponseStatus(event, 204)
  return null
})
