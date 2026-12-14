<script setup>
import BaseIcon from './BaseIcon.vue';

defineProps({
  icon: { type: String, required: true },
  label: { type: String, required: true },
  shortcut: { type: String, default: '' },
  pressed: { type: Boolean, default: undefined },
  tipSide: { type: String, default: 'center' },
});
</script>

<template>
  <button
    type="button"
    class="grid size-7 shrink-0 place-items-center rounded-lg transition-colors pointer-coarse:size-9"
    :class="
      pressed
        ? 'bg-accent-soft text-ink'
        : 'text-ink-2 hover:bg-hover hover:text-ink'
    "
    :aria-label="label"
    :aria-pressed="pressed"
    :data-tip="shortcut ? `${label}   ${shortcut}` : label"
    :data-tip-side="tipSide"
  >
    <BaseIcon :name="icon" />
  </button>
</template>
