<script setup>
import { ref } from 'vue';

const props = defineProps({
  side: { type: String, required: true },
  label: { type: String, required: true },
  min: { type: Number, required: true },
  max: { type: Number, required: true },
});

const width = defineModel({ type: Number, required: true });

const KEYBOARD_STEP = 16;
const isDragging = ref(false);
let startX = 0;
let startWidth = 0;

function resizeBy(delta) {
  const direction = props.side === 'end' ? 1 : -1;
  const next = startWidth + delta * direction;
  width.value = Math.round(Math.min(props.max, Math.max(props.min, next)));
}

function onPointerDown(event) {
  startX = event.clientX;
  startWidth = width.value;
  isDragging.value = true;
  event.currentTarget.setPointerCapture(event.pointerId);
}

function onPointerMove(event) {
  if (isDragging.value) resizeBy(event.clientX - startX);
}

function onKeydown(event) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  startWidth = width.value;
  resizeBy(event.key === 'ArrowRight' ? KEYBOARD_STEP : -KEYBOARD_STEP);
}
</script>

<template>
  <div
    role="separator"
    tabindex="0"
    aria-orientation="vertical"
    class="group z-10 -mx-1 flex w-2 shrink-0 cursor-col-resize touch-none items-center justify-center rounded-full max-md:hidden"
    :aria-label="label"
    :aria-valuenow="width"
    :aria-valuemin="min"
    :aria-valuemax="max"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="isDragging = false"
    @pointercancel="isDragging = false"
    @keydown="onKeydown"
  >
    <div
      class="h-10 w-1 rounded-full bg-line-strong transition-opacity group-hover:opacity-100"
      :class="isDragging ? 'opacity-100' : 'opacity-0'"
    />
  </div>
</template>
