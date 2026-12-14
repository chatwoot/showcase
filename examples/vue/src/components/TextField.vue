<script setup>
defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: '' },
  placeholder: { type: String, default: '' },
});

defineEmits(['update:modelValue']);
</script>

<template>
  <label class="field">
    <span v-if="label">{{ label }}</span>
    <input
      :value="modelValue"
      :placeholder="placeholder"
      @input="$emit('update:modelValue', $event.target.value)"
    />
  </label>
</template>

<style scoped>
.field {
  display: grid;
  gap: 6px;
  font: 500 13px/18px inherit;
  color: var(--muted);
}
input {
  padding: var(--pad);
  border-radius: 8px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--text);
  font: 14px/20px inherit;
}
</style>
