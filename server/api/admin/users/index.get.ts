export default defineEventHandler((event) => {
  requireAdmin(event)
  return listUsers(useDb())
})
