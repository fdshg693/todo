<script setup lang="ts">
type Tag = { id: number; name: string }

const { data: todos, refresh } = await useFetch<Todo[]>('/api/todos', { default: () => [] })
const { data: tags, refresh: refreshTags } = await useFetch<Tag[]>('/api/tags', { default: () => [] })
const filterIds = ref<number[]>([])
const query = ref('')
const filterStatuses = ref<Status[]>([])
const todosVersion = useTodosVersion()
// A todo is shown when its title matches the search, it has one of the selected statuses
// (any, when none is selected) and it has every selected tag.
const visibleTodos = computed(() =>
  todos.value.filter((t) =>
    titleMatches(t.title, query.value)
    && (!filterStatuses.value.length || filterStatuses.value.includes(t.status))
    && filterIds.value.every((id) => t.tagIds.includes(id))),
)
const tagName = (id: number) => tags.value.find((tag) => tag.id === id)?.name
const newTitle = ref('')
const newBody = ref('')
const newRemindAt = ref('')
const editingId = ref<number | null>(null)
const editTitle = ref('')
const editBody = ref('')
const editRemindAt = ref('')
const error = ref('')

async function send(request: () => Promise<unknown>): Promise<boolean> {
  error.value = ''
  try {
    await request()
  } catch (e) {
    error.value = (e as { data?: { message?: string } }).data?.message ?? 'TODO の保存に失敗しました。'
    return false
  }
  return true
}

async function add() {
  if (!newTitle.value.trim()) return
  if (!(await send(() => $fetch('/api/todos', { method: 'POST', body: { title: newTitle.value, body: newBody.value, remindAt: fromLocalInput(newRemindAt.value) } })))) return
  newTitle.value = ''
  newBody.value = ''
  newRemindAt.value = ''
  // Clear the search and filters so that they do not hide the new todo.
  query.value = ''
  filterStatuses.value = []
  filterIds.value = []
  await refreshTodos()
}

// Also tells the reminder toast to look at the todos again.
async function refreshTodos() {
  await refresh()
  todosVersion.value++
}

async function toggleTag(t: Todo, tagId: number) {
  const method = t.tagIds.includes(tagId) ? 'DELETE' : 'PUT'
  await $fetch(`/api/todos/${t.id}/tags/${tagId}`, { method })
  await refresh()
}

async function onTagsChanged() {
  await Promise.all([refreshTags(), refresh()])
  filterIds.value = filterIds.value.filter((id) => tags.value.some((tag) => tag.id === id))
}

async function setStatus(t: Todo, event: Event) {
  const status = (event.target as HTMLSelectElement).value
  await send(() => $fetch(`/api/todos/${t.id}`, { method: 'PATCH', body: { status } }))
  await refreshTodos()
}

function startEdit(t: Todo) {
  error.value = ''
  editingId.value = t.id
  editTitle.value = t.title
  editBody.value = t.body
  editRemindAt.value = toLocalInput(t.remindAt)
}

async function saveEdit(t: Todo) {
  if (!editTitle.value.trim()) return
  // The form stays open on failure so that the input is not lost.
  if (!(await send(() => $fetch(`/api/todos/${t.id}`, { method: 'PATCH', body: { title: editTitle.value, body: editBody.value, remindAt: fromLocalInput(editRemindAt.value) } })))) return
  editingId.value = null
  await refreshTodos()
}

async function remove(id: number) {
  await $fetch(`/api/todos/${id}`, { method: 'DELETE' })
  await refreshTodos()
}
</script>

<template>
  <div>
    <AppHeader />
    <h1>TODO</h1>
    <form @submit.prevent="add">
      <input v-model="newTitle" placeholder="タイトル" required />
      <textarea v-model="newBody" placeholder="本文（任意）" />
      <label style="display: block">リマインド時刻（任意）<input v-model="newRemindAt" type="datetime-local" /></label>
      <button type="submit">追加</button>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
    <input v-model="query" type="search" placeholder="タイトルで検索" />
    <fieldset>
      <legend>ステータスで絞り込み</legend>
      <label v-for="s in STATUSES" :key="s">
        <input v-model="filterStatuses" type="checkbox" :value="s" />{{ STATUS_LABELS[s] }}
      </label>
      <button v-if="filterStatuses.length" type="button" @click="filterStatuses = []">解除</button>
    </fieldset>
    <TagManager :tags="tags" @changed="onTagsChanged" />
    <fieldset v-if="tags.length">
      <legend>タグで絞り込み（選んだタグをすべて持つ TODO）</legend>
      <label v-for="tag in tags" :key="tag.id">
        <input v-model="filterIds" type="checkbox" :value="tag.id" />{{ tag.name }}
      </label>
      <button v-if="filterIds.length" type="button" @click="filterIds = []">解除</button>
    </fieldset>
    <p v-if="(query.trim() || filterStatuses.length || filterIds.length) && !visibleTodos.length">該当する TODO はありません。</p>
    <ul>
      <li v-for="t in visibleTodos" :key="t.id">
        <select :value="t.status" aria-label="ステータス" @change="setStatus(t, $event)">
          <option v-for="s in STATUSES" :key="s" :value="s">{{ STATUS_LABELS[s] }}</option>
        </select>
        <form v-if="editingId === t.id" @submit.prevent="saveEdit(t)" @keyup.esc="editingId = null">
          <input v-model="editTitle" placeholder="タイトル" required />
          <textarea v-model="editBody" placeholder="本文（任意）" />
          <label style="display: block">リマインド時刻（任意）<input v-model="editRemindAt" type="datetime-local" /></label>
          <button type="submit">保存</button>
          <button type="button" @click="editingId = null">キャンセル</button>
        </form>
        <template v-else>
          <span :style="{ textDecoration: t.status === 'done' ? 'line-through' : 'none' }">{{ t.title }}</span>
          <!-- The server does not know the browser's time zone. -->
          <ClientOnly><small v-if="t.remindAt"> リマインド: {{ formatDateTime(t.remindAt) }}</small></ClientOnly>
          <button @click="startEdit(t)">編集</button>
        </template>
        <button @click="remove(t.id)">削除</button>
        <small v-for="id in t.tagIds" :key="id"> #{{ tagName(id) }}</small>
        <details v-if="tags.length">
          <summary>タグ</summary>
          <label v-for="tag in tags" :key="tag.id">
            <input type="checkbox" :checked="t.tagIds.includes(tag.id)" @change="toggleTag(t, tag.id)" />{{ tag.name }}
          </label>
        </details>
        <p v-if="t.body && editingId !== t.id" style="white-space: pre-wrap">{{ t.body }}</p>
      </li>
    </ul>
  </div>
</template>
