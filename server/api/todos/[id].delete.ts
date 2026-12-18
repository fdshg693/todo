export default defineEventHandler((event) => {
  const id = Number(getRouterParam(event, 'id'))
  const r = useDb().prepare('DELETE FROM todos WHERE id = ?').run(id)
  if (!r.changes) throw createError({ statusCode: 404, statusMessage: 'not found' })
  setResponseStatus(event, 204)
  return null
})
