<script setup>
import BaseIcon from './BaseIcon.vue';

defineProps({
  label: { type: String, required: true },
  hint: { type: String, default: '' },
  swatch: { type: String, default: '' },
  checked: { type: Boolean, required: true },
});
</script>

<template>
  <button
    type="button"
    class="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-start text-ui text-ink hover:bg-hover focus-visible:bg-hover focus-visible:outline-none pointer-coarse:py-2.5"
    role="menuitemradio"
    :aria-checked="checked"
  >
    <span class="grid size-4 shrink-0 place-items-center">
      <BaseIcon v-if="checked" name="check" />
    </span>
    <span
      v-if="swatch"
      class="size-3.5 shrink-0 rounded-full border border-line-strong"
      :style="{ background: swatch }"
    />
    <span class="min-w-0 flex-1 truncate">{{ label }}</span>
    <span v-if="hint" class="text-xs text-ink-3 tabular-nums">{{ hint }}</span>
  </button>
</template>
