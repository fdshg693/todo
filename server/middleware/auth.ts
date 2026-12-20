export default defineEventHandler((event) => {
  const { pathname } = getRequestURL(event)
  if (!pathname.startsWith('/api/') || pathname === '/api/auth/login') return
  requireUser(event)
})
