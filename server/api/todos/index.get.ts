export default defineEventHandler(() => {
  const rows = useDb().prepare('SELECT * FROM todos ORDER BY id').all() as TodoRow[]
  return rows.map(toTodo)
})
