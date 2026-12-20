export default defineEventHandler((event) => {
  requireAdmin(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!unlockUser(useDb(), { id })) throw createError({ statusCode: 404, statusMessage: 'not found' })
  setResponseStatus(event, 204)
  return null
})
