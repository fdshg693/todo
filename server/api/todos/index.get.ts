export default defineEventHandler((event) => {
  const db = useDb()
  const tagIds = tagIdsByTodo(db, requireUser(event).id)
  const rows = db.prepare('SELECT * FROM todos ORDER BY id').all() as TodoRow[]
  return rows.map((r) => ({ ...toTodo(r), tagIds: tagIds.get(r.id) ?? [] }))
})
