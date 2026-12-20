<script setup lang="ts">
const props = defineProps<{ userId: number }>()
const storageKey = `reminder-notified:${props.userId}`
const todos = ref<Todo[]>([])
const shownIds = ref<number[]>([])
// Changes on every notification so that the toast appears anew.
const round = ref(0)
const shown = computed(() => todos.value.filter((t) => shownIds.value.includes(t.id)))

// Kept in localStorage so that a reload does not notify again within 30 minutes.
function load(): Notified {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

let latest = 0
async function check() {
  const request = ++latest
  // A failure (offline, expired session) is retried at the next check.
  const list = await $fetch<Todo[]>('/api/todos').catch(() => null)
  if (!list || request !== latest) return
  const now = Date.now()
  const { ids, notified } = takeNotifications(list, load(), now)
  localStorage.setItem(storageKey, JSON.stringify(notified))
  todos.value = list
  // There is one toast: new todos join the ones already on it, and done or deleted ones leave.
  shownIds.value = [...new Set([...shownIds.value, ...ids])].filter((id) => list.some((t) => t.id === id && isOverdue(t, now)))
  if (ids.length) round.value++
}

useInterval(check, 15_000)
watch(useTodosVersion(), check)
</script>

<template>
  <div v-if="shown.length" :key="round" class="toast" role="alert">
    <strong>未完了のリマインドが {{ shown.length }} 件あります</strong>
    <ul>
      <li v-for="t in shown" :key="t.id">
        {{ t.title }}（{{ STATUS_LABELS[t.status] }}・{{ formatDateTime(t.remindAt!) }}）
      </li>
    </ul>
    <NuxtLink to="/reminders">一覧を見る</NuxtLink>
    <button type="button" @click="shownIds = []">閉じる</button>
  </div>
</template>

<style scoped>
.toast {
  position: fixed;
  right: 1rem;
  bottom: 1rem;
  z-index: 1;
  width: min(320px, calc(100vw - 4rem));
  max-height: 50vh;
  overflow-y: auto;
  padding: 1rem;
  border: 1px solid #c80;
  border-radius: 6px;
  background: #fff8e6;
  box-shadow: 0 2px 8px #0003;
  font-family: sans-serif;
  animation: appear 0.3s ease-out;
}

@keyframes appear {
  from {
    opacity: 0;
    transform: translateY(1rem);
  }
}
</style>
