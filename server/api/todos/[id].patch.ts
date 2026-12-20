export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const input = await readBody<{ title?: unknown; body?: unknown; status?: unknown; remindAt?: unknown }>(event)
  let todo
  try {
    todo = updateTodo(useDb(), id, input ?? {})
  } catch (e) {
    throw toTodoError(e)
  }
  if (!todo) throw createError({ statusCode: 404, statusMessage: 'not found' })
  return todo
})
