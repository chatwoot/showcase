<script setup>
defineProps({
  label: { type: String, default: 'Button' },
  variant: {
    type: String,
    default: 'solid',
    validator: value => ['solid', 'outline', 'ghost'].includes(value),
  },
  color: {
    type: String,
    default: 'brand',
    validator: value => ['brand', 'danger'].includes(value),
  },
  disabled: { type: Boolean, default: false },
  count: { type: Number, default: 0 },
});

defineEmits(['click']);

const TONES = {
  brand: {
    solid: 'border-brand bg-brand text-white',
    outline: 'border-brand text-brand dark:text-sky-300',
    ghost: 'border-transparent text-brand dark:text-sky-300',
  },
  danger: {
    solid: 'border-danger bg-danger text-white',
    outline: 'border-danger text-danger dark:text-red-300',
    ghost: 'border-transparent text-danger dark:text-red-300',
  },
};
</script>

<template>
  <button
    type="button"
    class="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
    :class="TONES[color][variant]"
    :disabled="disabled"
    @click="$emit('click', $event)"
  >
    {{ label }}
    <span v-if="count" class="rounded-full bg-black/20 px-1.5 text-xs">
      {{ count }}
    </span>
  </button>
</template>
