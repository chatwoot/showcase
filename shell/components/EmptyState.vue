<script setup>
import BaseIcon from './BaseIcon.vue';

defineProps({
  title: { type: String, required: true },
  icon: { type: String, required: true },
});
</script>

<template>
  <div class="px-6 py-12 text-center">
    <span
      class="mx-auto mb-3 grid size-9 place-items-center rounded-lg bg-raised text-ink-3"
    >
      <BaseIcon :name="icon" />
    </span>
    <p class="font-medium text-ink">{{ title }}</p>
    <p class="mx-auto mt-1 max-w-64 text-ink-2">
      <slot />
    </p>
  </div>
</template>
