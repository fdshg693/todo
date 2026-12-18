export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const body = await readBody<{ text?: unknown; done?: unknown }>(event)
  const db = useDb()
  const row = db.prepare('SELECT * FROM todos WHERE id = ?').get(id) as TodoRow | undefined
  if (!row) throw createError({ statusCode: 404, statusMessage: 'not found' })
  let text = row.text
  let done = row.done
  if (body?.text !== undefined) {
    const t = typeof body.text === 'string' ? body.text.trim() : ''
    if (!t) throw createError({ statusCode: 400, statusMessage: 'text must not be empty' })
    text = t
  }
  if (body?.done !== undefined) {
    if (typeof body.done !== 'boolean') throw createError({ statusCode: 400, statusMessage: 'done must be boolean' })
    done = body.done ? 1 : 0
  }
  db.prepare('UPDATE todos SET text = ?, done = ? WHERE id = ?').run(text, done, id)
  return toTodo({ id, text, done })
})
