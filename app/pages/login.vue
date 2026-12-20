<script setup lang="ts">
const username = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)

async function login() {
  error.value = ''
  busy.value = true
  try {
    await $fetch('/api/auth/login', { method: 'POST', body: { username: username.value, password: password.value } })
    await navigateTo('/', { external: true })
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode
    error.value = status === 423
      ? 'アカウントがロックされています。管理者に解除を依頼してください。'
      : status === 401
        ? 'ユーザー名またはパスワードが違います。'
        : 'ログインに失敗しました。'
    password.value = ''
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div>
    <h1>ログイン</h1>
    <form @submit.prevent="login">
      <p><input v-model="username" placeholder="ユーザー名" autocomplete="username" required /></p>
      <p><input v-model="password" type="password" placeholder="パスワード" autocomplete="current-password" required /></p>
      <button type="submit" :disabled="busy">ログイン</button>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
  </div>
</template>
