<script setup lang="ts">
type Todo = { id: number; text: string; done: boolean; tagIds: number[] }
type Tag = { id: number; name: string }

const { data: todos, refresh } = await useFetch<Todo[]>('/api/todos', { default: () => [] })
const { data: tags, refresh: refreshTags } = await useFetch<Tag[]>('/api/tags', { default: () => [] })
const filterIds = ref<number[]>([])
// A todo is shown when it has every selected tag.
const visibleTodos = computed(() => todos.value.filter((t) => filterIds.value.every((id) => t.tagIds.includes(id))))
const tagName = (id: number) => tags.value.find((tag) => tag.id === id)?.name
const newText = ref('')
const editingId = ref<number | null>(null)
const editText = ref('')

async function add() {
  const text = newText.value.trim()
  if (!text) return
  await $fetch('/api/todos', { method: 'POST', body: { text } })
  newText.value = ''
  // A new todo has no tags, so a filter would hide it.
  filterIds.value = []
  await refresh()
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

async function toggle(t: Todo) {
  await $fetch(`/api/todos/${t.id}`, { method: 'PATCH', body: { done: !t.done } })
  await refresh()
}

function startEdit(t: Todo) {
  editingId.value = t.id
  editText.value = t.text
}

async function saveEdit(t: Todo) {
  const text = editText.value.trim()
  editingId.value = null
  if (!text || text === t.text) return
  await $fetch(`/api/todos/${t.id}`, { method: 'PATCH', body: { text } })
  await refresh()
}

async function remove(id: number) {
  await $fetch(`/api/todos/${id}`, { method: 'DELETE' })
  await refresh()
}
</script>

<template>
  <div>
    <AppHeader />
    <h1>TODO</h1>
    <form @submit.prevent="add">
      <input v-model="newText" placeholder="やること" />
      <button type="submit">追加</button>
    </form>
    <TagManager :tags="tags" @changed="onTagsChanged" />
    <fieldset v-if="tags.length">
      <legend>タグで絞り込み（選んだタグをすべて持つ TODO）</legend>
      <label v-for="tag in tags" :key="tag.id">
        <input v-model="filterIds" type="checkbox" :value="tag.id" />{{ tag.name }}
      </label>
      <button v-if="filterIds.length" type="button" @click="filterIds = []">解除</button>
    </fieldset>
    <p v-if="filterIds.length && !visibleTodos.length">該当する TODO はありません。</p>
    <ul>
      <li v-for="t in visibleTodos" :key="t.id">
        <input type="checkbox" :checked="t.done" @change="toggle(t)" />
        <input
          v-if="editingId === t.id"
          v-model="editText"
          @keyup.enter="saveEdit(t)"
          @keyup.esc="editingId = null"
          @blur="saveEdit(t)"
        />
        <span v-else :style="{ textDecoration: t.done ? 'line-through' : 'none' }">{{ t.text }}</span>
        <button v-if="editingId !== t.id" @click="startEdit(t)">編集</button>
        <button @click="remove(t.id)">削除</button>
        <small v-for="id in t.tagIds" :key="id"> #{{ tagName(id) }}</small>
        <details v-if="tags.length">
          <summary>タグ</summary>
          <label v-for="tag in tags" :key="tag.id">
            <input type="checkbox" :checked="t.tagIds.includes(tag.id)" @change="toggleTag(t, tag.id)" />{{ tag.name }}
          </label>
        </details>
      </li>
    </ul>
  </div>
</template>
