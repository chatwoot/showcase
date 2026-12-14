<script setup>
import BaseIcon from './BaseIcon.vue';

defineProps({
  options: { type: Array, required: true },
  label: { type: String, required: true },
});

const model = defineModel({ type: String, required: true });
</script>

<template>
  <div
    role="radiogroup"
    class="flex shrink-0 rounded-lg bg-raised p-0.5"
    :aria-label="label"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="radio"
      class="flex h-6 items-center gap-1.5 rounded-md px-1.5 text-xs font-medium transition-colors pointer-coarse:h-8 pointer-coarse:px-2.5"
      :class="
        model === option.value
          ? 'bg-surface text-ink shadow-xs'
          : 'text-ink-2 hover:text-ink'
      "
      :aria-checked="model === option.value"
      :aria-label="option.label"
      :data-tip="option.tip"
      @click="model = option.value"
    >
      <BaseIcon :name="option.icon" />
    </button>
  </div>
</template>
