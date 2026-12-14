<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';

const GAP = 8;
const EDGE = 8;

const isOpen = ref(false);
const root = ref(null);
const panel = ref(null);
const position = ref({});

function close() {
  isOpen.value = false;
}

function toggle() {
  isOpen.value = !isOpen.value;
}

function place() {
  const trigger = root.value.getBoundingClientRect();
  const opensUpward = trigger.top > window.innerHeight / 2;
  const vertical = opensUpward
    ? { bottom: `${window.innerHeight - trigger.top + GAP}px` }
    : { top: `${trigger.bottom + GAP}px` };
  const horizontal = {
    right: `${Math.max(EDGE, window.innerWidth - trigger.right)}px`,
  };
  position.value = { ...vertical, ...horizontal };
}

function keepOnScreen() {
  const { left, right } = panel.value.getBoundingClientRect();
  const { top, bottom } = position.value;
  const vertical = top ? { top } : { bottom };
  if (left < EDGE) position.value = { ...vertical, left: `${EDGE}px` };
  else if (right > window.innerWidth - EDGE) {
    position.value = { ...vertical, right: `${EDGE}px` };
  }
}

function onOutsidePointer(event) {
  if (!root.value.contains(event.target)) close();
}

function stopListening() {
  document.removeEventListener('pointerdown', onOutsidePointer, true);
  window.removeEventListener('blur', close);
  window.removeEventListener('resize', close);
}

function onKeydown(event) {
  if (!isOpen.value) return;
  if (event.key === 'Escape') {
    close();
    root.value.querySelector('button').focus();
    return;
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  event.preventDefault();
  const items = [...panel.value.querySelectorAll('button')];
  const offset = event.key === 'ArrowDown' ? 1 : -1;
  const index = items.indexOf(document.activeElement);
  items[(index + offset + items.length) % items.length].focus();
}

watch(isOpen, async open => {
  if (!open) {
    stopListening();
    return;
  }
  place();
  document.addEventListener('pointerdown', onOutsidePointer, true);
  window.addEventListener('blur', close);
  window.addEventListener('resize', close);
  await nextTick();
  keepOnScreen();
  const checked = panel.value.querySelector('[aria-checked="true"]');
  (checked ?? panel.value.querySelector('button'))?.focus();
});

onBeforeUnmount(stopListening);
</script>

<template>
  <div ref="root" class="shrink-0" @keydown="onKeydown">
    <slot name="trigger" :is-open="isOpen" :toggle="toggle" />
    <div
      v-if="isOpen"
      ref="panel"
      role="menu"
      class="fixed z-50 max-h-[70dvh] min-w-48 overflow-y-auto rounded-lg bg-surface p-1 shadow-pop transition-[opacity,scale] duration-100 starting:scale-95 starting:opacity-0"
      :style="position"
    >
      <slot :close="close" />
    </div>
  </div>
</template>
