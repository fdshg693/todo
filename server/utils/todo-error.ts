export function toTodoError(e: unknown) {
  if (e instanceof DuplicateTitleError) return createError({ statusCode: 409, message: e.message })
  if (e instanceof RangeError) return createError({ statusCode: 400, message: e.message })
  return e
}
