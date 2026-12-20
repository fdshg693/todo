export default defineNuxtRouteMiddleware(async (to) => {
  const user = useUser()
  // Ask the server on every navigation so that an expired session is noticed.
  user.value = await useRequestFetch()<CurrentUser>('/api/auth/me').catch(() => null)
  if (!user.value) return to.path === '/login' ? undefined : navigateTo('/login')
  if (to.path === '/login') return navigateTo('/')
  if (to.path === '/admin' && user.value.role !== 'admin') return navigateTo('/')
})
