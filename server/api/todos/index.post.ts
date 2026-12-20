export default defineEventHandler(async (event) => {
  const input = await readBody<{ title?: unknown; body?: unknown; status?: unknown; remindAt?: unknown }>(event)
  try {
    const todo = createTodo(useDb(), input ?? {})
    setResponseStatus(event, 201)
    return todo
  } catch (e) {
    throw toTodoError(e)
  }
})
