<script setup lang="ts">
const user = useUser()
</script>

<template>
  <ClientOnly>
    <ReminderToast v-if="user" :key="user.id" :user-id="user.id" />
  </ClientOnly>
  <main style="max-width: 480px; margin: 2rem auto; font-family: sans-serif">
    <NuxtPage />
  </main>
</template>
