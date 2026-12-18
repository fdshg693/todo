<script setup lang="ts">
type Todo = { id: number; text: string; done: boolean }

const { data: todos, refresh } = await useFetch<Todo[]>('/api/todos', { default: () => [] })
const newText = ref('')
const editingId = ref<number | null>(null)
const editText = ref('')

async function add() {
  const text = newText.value.trim()
  if (!text) return
  await $fetch('/api/todos', { method: 'POST', body: { text } })
  newText.value = ''
  await refresh()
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
  <main style="max-width: 480px; margin: 2rem auto; font-family: sans-serif">
    <h1>TODO</h1>
    <form @submit.prevent="add">
      <input v-model="newText" placeholder="やること" />
      <button type="submit">追加</button>
    </form>
    <ul>
      <li v-for="t in todos" :key="t.id">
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
      </li>
    </ul>
  </main>
</template>
