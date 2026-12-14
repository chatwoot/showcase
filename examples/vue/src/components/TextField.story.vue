<script setup>
import TextField from './TextField.vue';
</script>

<template>
  <Story title="Components/Forms/Text field" :layout="{ type: 'single' }">
    <Variant
      title="Playground"
      :component="TextField"
      :init-state="{ label: 'Email', placeholder: 'you@example.com' }"
    />
  </Story>
</template>
