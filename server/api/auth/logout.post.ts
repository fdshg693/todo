export default defineEventHandler((event) => {
  const token = getCookie(event, SESSION_COOKIE)
  if (token) deleteSession(useDb(), token)
  deleteCookie(event, SESSION_COOKIE, { path: '/' })
  setResponseStatus(event, 204)
  return null
})
