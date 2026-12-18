export default defineEventHandler(async (event) => {
  const body = await readBody<{ text?: unknown }>(event)
  const text = typeof body?.text === 'string' ? body.text.trim() : ''
  if (!text) throw createError({ statusCode: 400, statusMessage: 'text is required' })
  const r = useDb().prepare('INSERT INTO todos (text) VALUES (?)').run(text)
  setResponseStatus(event, 201)
  return { id: Number(r.lastInsertRowid), text, done: false }
})
