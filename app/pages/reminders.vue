<script setup lang="ts">
// Loaded in the browser only: the times are shown in its time zone.
const { data: todos, error: loadError, refresh } = useFetch<Todo[]>('/api/todos', { key: 'reminder-todos', server: false })
const now = ref(Date.now())
const overdue = computed(() =>
  (todos.value ?? [])
    .filter((t) => isOverdue(t, now.value))
    .sort((a, b) => Date.parse(a.remindAt!) - Date.parse(b.remindAt!)),
)
const todosVersion = useTodosVersion()
const error = ref('')

async function reload() {
  await refresh()
  now.value = Date.now()
}

async function setStatus(t: Todo, event: Event) {
  const status = (event.target as HTMLSelectElement).value
  error.value = ''
  try {
    await $fetch(`/api/todos/${t.id}`, { method: 'PATCH', body: { status } })
  } catch (e) {
    error.value = (e as { data?: { message?: string } }).data?.message ?? 'TODO の保存に失敗しました。'
  }
  await reload()
  todosVersion.value++
}

useInterval(reload, 15_000)
</script>

<template>
  <div>
    <AppHeader />
    <h1>未完了リマインド</h1>
    <p>リマインド時刻を過ぎて、完了していない TODO です。</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <ClientOnly>
      <p v-if="loadError" role="alert">TODO を読み込めませんでした。</p>
      <p v-else-if="!todos">読み込み中…</p>
      <p v-else-if="!overdue.length">該当する TODO はありません。</p>
      <ul v-else>
        <li v-for="t in overdue" :key="t.id">
          <select :value="t.status" aria-label="ステータス" @change="setStatus(t, $event)">
            <option v-for="s in STATUSES" :key="s" :value="s">{{ STATUS_LABELS[s] }}</option>
          </select>
          {{ t.title }}
          <small> リマインド: {{ formatDateTime(t.remindAt!) }}</small>
          <p v-if="t.body" style="white-space: pre-wrap">{{ t.body }}</p>
        </li>
      </ul>
    </ClientOnly>
  </div>
</template>
