<template>
  <div class="min-h-dvh bg-sber-gray-light" />
</template>

<script setup lang="ts">
definePageMeta({ layout: false })

const route = useRoute()

await navigateTo(
  {
    path: '/premium/pay',
    query: route.query,
  },
  { replace: true },
)
</script>
