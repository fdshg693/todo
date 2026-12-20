<script setup lang="ts">
const user = useUser()

async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await navigateTo('/login', { external: true })
}
</script>

<template>
  <nav v-if="user">
    {{ user.username }}
    <NuxtLink to="/">TODO</NuxtLink>
    <NuxtLink v-if="user.role === 'admin'" to="/admin">ユーザー管理</NuxtLink>
    <button @click="logout">ログアウト</button>
  </nav>
</template>
