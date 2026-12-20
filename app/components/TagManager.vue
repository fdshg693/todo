<script setup lang="ts">
type Tag = { id: number; name: string }

defineProps<{ tags: Tag[] }>()
const emit = defineEmits<{ changed: [] }>()
const newName = ref('')
const editingId = ref<number | null>(null)
const editName = ref('')
const error = ref('')

async function send(request: () => Promise<unknown>): Promise<boolean> {
  error.value = ''
  try {
    await request()
  } catch (e) {
    error.value = (e as { data?: { message?: string } }).data?.message ?? 'タグの操作に失敗しました。'
    return false
  }
  emit('changed')
  return true
}

async function add() {
  if (!newName.value.trim()) return
  if (await send(() => $fetch('/api/tags', { method: 'POST', body: { name: newName.value } }))) newName.value = ''
}

function startEdit(tag: Tag) {
  editingId.value = tag.id
  editName.value = tag.name
}

async function saveEdit(tag: Tag) {
  if (editingId.value !== tag.id) return
  const name = editName.value.trim()
  editingId.value = null
  if (!name || name === tag.name) return
  await send(() => $fetch(`/api/tags/${tag.id}`, { method: 'PATCH', body: { name } }))
}

async function remove(tag: Tag) {
  if (!confirm(`タグ「${tag.name}」を削除しますか？ 付けていた TODO からも外れます。`)) return
  await send(() => $fetch(`/api/tags/${tag.id}`, { method: 'DELETE' }))
}
</script>

<template>
  <details>
    <summary>タグの管理</summary>
    <form @submit.prevent="add">
      <input v-model="newName" placeholder="新しいタグ" maxlength="32" />
      <button type="submit">タグ追加</button>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
    <ul>
      <li v-for="tag in tags" :key="tag.id">
        <template v-if="editingId === tag.id">
          <input
            v-model="editName"
            maxlength="32"
            @keyup.enter="saveEdit(tag)"
            @keyup.esc="editingId = null"
            @blur="saveEdit(tag)"
          />
        </template>
        <template v-else>
          {{ tag.name }}
          <button @click="startEdit(tag)">名前変更</button>
        </template>
        <button @click="remove(tag)">削除</button>
      </li>
    </ul>
  </details>
</template>
