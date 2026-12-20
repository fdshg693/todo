<script setup lang="ts">
type Row = { id: number; username: string; role: string; locked: boolean; failedAttempts: number }

const { data: users, refresh } = await useFetch<Row[]>('/api/admin/users', { default: () => [] })
const username = ref('')
const password = ref('')
const error = ref('')

async function create() {
  error.value = ''
  try {
    await $fetch('/api/admin/users', { method: 'POST', body: { username: username.value, password: password.value } })
    username.value = ''
    password.value = ''
    await refresh()
  } catch (e) {
    error.value = (e as { data?: { message?: string } }).data?.message ?? '作成に失敗しました。'
  }
}

async function unlock(id: number) {
  await $fetch(`/api/admin/users/${id}/unlock`, { method: 'POST' })
  await refresh()
}
</script>

<template>
  <div>
    <AppHeader />
    <h1>ユーザー管理</h1>
    <form @submit.prevent="create">
      <input v-model="username" placeholder="ユーザー名" autocomplete="off" required />
      <input v-model="password" type="password" placeholder="パスワード（8文字以上）" autocomplete="new-password" minlength="8" required />
      <button type="submit">ユーザー作成</button>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
    <ul>
      <li v-for="u in users" :key="u.id">
        {{ u.username }}（{{ u.role === 'admin' ? '管理者' : '一般' }}）
        失敗 {{ u.failedAttempts }} 回
        <template v-if="u.locked">
          <strong>ロック中</strong>
          <button @click="unlock(u.id)">解除</button>
        </template>
      </li>
    </ul>
  </div>
</template>
