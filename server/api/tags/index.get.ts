export default defineEventHandler((event) => listTags(useDb(), requireUser(event).id))
