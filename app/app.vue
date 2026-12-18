<script setup lang="ts">
type Todo = { id: number; text: string; done: boolean }

const todos = ref<Todo[]>([])
const newText = ref('')
let nextId = 1

function add() {
  const text = newText.value.trim()
  if (!text) return
  todos.value.push({ id: nextId++, text, done: false })
  newText.value = ''
}

function remove(id: number) {
  todos.value = todos.value.filter((t) => t.id !== id)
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
        <label :style="{ textDecoration: t.done ? 'line-through' : 'none' }">
          <input v-model="t.done" type="checkbox" />
          {{ t.text }}
        </label>
        <button @click="remove(t.id)">削除</button>
      </li>
    </ul>
  </main>
</template>
