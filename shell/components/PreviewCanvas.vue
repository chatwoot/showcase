<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import BaseIcon from './BaseIcon.vue';
import {
  config,
  connectSandbox,
  currentStory,
  mode,
  openPanel,
  sandboxUrl,
  settings,
  state,
  stories,
} from '../store.js';

const ADD_STORY_COMMAND = 'npx showcase add src/components/Button.vue';
const BENCH_CLASS =
  'relative min-h-0 flex-1 bg-bench bg-[radial-gradient(var(--dot)_1px,transparent_1px)] bg-size-[1rem_1rem]';
const COMMAND_CLASS =
  'mt-3 overflow-x-auto rounded-lg bg-raised p-3 font-mono text-xs text-ink';
const MIN_WIDTH = 240;
const MIN_HEIGHT = 160;
const READOUT_HEIGHT = 52;

const bench = ref(null);
const frame = ref(null);
const benchSize = ref({ width: 0, height: 0 });
const src = ref(sandboxUrl());
const draft = ref(null);
const dismissedErrorId = ref(0);
let dragStart = null;

const viewport = computed(() => draft.value ?? settings.viewport);

const available = computed(() => ({
  width: benchSize.value.width,
  height: benchSize.value.height - (viewport.value ? READOUT_HEIGHT : 0),
}));

const scale = computed(() => {
  if (!viewport.value) return 1;
  return Math.min(
    1,
    available.value.width / viewport.value.width,
    available.value.height / viewport.value.height
  );
});

const slotStyle = computed(() => {
  if (!viewport.value) return null;
  return {
    width: `${viewport.value.width * scale.value}px`,
    height: `${viewport.value.height * scale.value}px`,
  };
});

const sheetStyle = computed(() => {
  if (!viewport.value) return null;
  return {
    width: `${viewport.value.width}px`,
    height: `${viewport.value.height}px`,
    transform: `scale(${scale.value})`,
  };
});

const zoomLabel = computed(() =>
  scale.value < 1 ? `at ${Math.round(scale.value * 100)}%` : ''
);

const visibleError = computed(() => {
  if (currentStory.value?.auto) return null;
  const latest = state.events.find(entry => entry.kind === 'error');
  return latest && latest.id !== dismissedErrorId.value ? latest : null;
});

const observer = new ResizeObserver(([entry]) => {
  benchSize.value = {
    width: entry.contentRect.width,
    height: entry.contentRect.height,
  };
});

function startDrag(axis, event) {
  const size = viewport.value ?? available.value;
  dragStart = {
    axis,
    x: event.clientX,
    y: event.clientY,
    width: Math.round(size.width),
    height: Math.round(size.height),
    scale: scale.value,
  };
  draft.value = {
    id: 'custom',
    width: dragStart.width,
    height: dragStart.height,
  };
  event.currentTarget.setPointerCapture(event.pointerId);
}

function onDrag(event) {
  if (!dragStart) return;
  const deltaX = ((event.clientX - dragStart.x) * 2) / dragStart.scale;
  const deltaY = (event.clientY - dragStart.y) / dragStart.scale;
  const resizesWidth = dragStart.axis !== 'height';
  const resizesHeight = dragStart.axis !== 'width';
  draft.value = {
    id: 'custom',
    width: resizesWidth
      ? Math.max(MIN_WIDTH, Math.round(dragStart.width + deltaX))
      : dragStart.width,
    height: resizesHeight
      ? Math.max(MIN_HEIGHT, Math.round(dragStart.height + deltaY))
      : dragStart.height,
  };
}

function endDrag() {
  if (!dragStart) return;
  settings.viewport = draft.value;
  draft.value = null;
  dragStart = null;
}

function rotate() {
  const { width, height } = settings.viewport;
  settings.viewport = { id: 'custom', width: height, height: width };
}

const sheetClass = computed(() => {
  if (mode.value !== 'grid') {
    return viewport.value ? 'bg-surface shadow-sheet' : 'bg-surface';
  }
  return viewport.value ? 'outline-1 outline-line-strong outline-dashed' : '';
});

watch(
  () => state.sandboxKey,
  () => {
    src.value = sandboxUrl();
  }
);

watch(
  frame,
  element => {
    if (element) connectSandbox(element.contentWindow);
  },
  { flush: 'post' }
);

watch(
  bench,
  element => {
    observer.disconnect();
    if (element) observer.observe(element);
  },
  { flush: 'post' }
);

onBeforeUnmount(() => observer.disconnect());
</script>

<template>
  <section :class="BENCH_CLASS" aria-label="Preview">
    <div
      v-if="state.loading"
      class="absolute inset-x-3 top-0 z-20 h-0.5 overflow-hidden rounded-full"
      role="progressbar"
      aria-label="Loading story"
    >
      <div class="h-full w-1/3 animate-progress rounded-full bg-accent" />
    </div>

    <div
      v-if="state.manifest && !stories.length"
      class="absolute inset-0 grid place-items-center p-6"
    >
      <div class="max-w-md rounded-lg border border-line bg-surface p-6">
        <p class="text-sm font-semibold">Add your first story</p>
        <p class="mt-1 text-ink-2">
          A story is a file next to a component that shows it in the states you
          care about. Create one from the terminal:
        </p>
        <pre :class="COMMAND_CLASS">{{ ADD_STORY_COMMAND }}</pre>
      </div>
    </div>

    <div
      v-else
      ref="bench"
      class="absolute inset-0 flex flex-col items-center"
      :class="viewport ? 'px-3' : ''"
    >
      <div
        class="relative"
        :class="viewport ? '' : 'size-full'"
        :style="slotStyle"
      >
        <div
          class="absolute start-0 top-0 origin-top-left overflow-hidden transition-shadow"
          :class="[viewport ? 'rounded-lg' : 'size-full', sheetClass]"
          :style="sheetStyle"
        >
          <iframe
            :key="state.sandboxKey"
            ref="frame"
            class="size-full border-0"
            :class="draft ? 'pointer-events-none' : ''"
            :title="config.title"
            :src="src"
          />
        </div>

        <template v-if="viewport">
          <div
            class="group absolute inset-y-0 -end-3 flex w-3 cursor-ew-resize touch-none items-center justify-center"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize preview width"
            @pointerdown="startDrag('width', $event)"
            @pointermove="onDrag"
            @pointerup="endDrag"
            @pointercancel="endDrag"
          >
            <span
              class="h-10 w-1 rounded-full bg-line-strong transition-opacity group-hover:opacity-100"
              :class="draft ? 'opacity-100' : 'opacity-60'"
            />
          </div>
          <div
            class="group absolute inset-x-0 -bottom-3 flex h-3 cursor-ns-resize touch-none items-center justify-center"
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize preview height"
            @pointerdown="startDrag('height', $event)"
            @pointermove="onDrag"
            @pointerup="endDrag"
            @pointercancel="endDrag"
          >
            <span
              class="h-1 w-10 rounded-full bg-line-strong transition-opacity group-hover:opacity-100"
              :class="draft ? 'opacity-100' : 'opacity-60'"
            />
          </div>
        </template>
        <div
          class="absolute grid size-4 cursor-nwse-resize touch-none place-items-center text-ink-3 transition-colors hover:text-ink"
          :class="viewport ? '-end-3.5 -bottom-3.5' : 'end-0.5 bottom-0.5'"
          aria-label="Resize preview"
          data-tip="Drag to resize"
          data-tip-side="end"
          @pointerdown="startDrag('both', $event)"
          @pointermove="onDrag"
          @pointerup="endDrag"
          @pointercancel="endDrag"
        >
          <BaseIcon name="grip" />
        </div>
      </div>

      <div
        v-if="viewport"
        class="mt-3 flex h-7 shrink-0 items-center gap-1 rounded-md border border-line bg-surface ps-3 pe-1 text-xs text-ink-2 tabular-nums"
      >
        <span class="font-medium text-ink">
          {{ viewport.width }} × {{ viewport.height }}
        </span>
        <span v-if="zoomLabel">{{ zoomLabel }}</span>
        <button
          type="button"
          class="ms-1 grid size-5 place-items-center rounded-sm hover:bg-hover hover:text-ink"
          aria-label="Rotate"
          data-tip="Rotate"
          @click="rotate"
        >
          <BaseIcon name="rotate" class="size-3.5" />
        </button>
        <button
          type="button"
          class="grid size-5 place-items-center rounded-sm hover:bg-hover hover:text-ink"
          aria-label="Fit to window"
          data-tip="Fit to window"
          @click="settings.viewport = null"
        >
          <BaseIcon name="close" class="size-3.5" />
        </button>
      </div>
    </div>

    <div
      v-if="visibleError"
      class="absolute start-3 bottom-3 z-30 flex max-w-[min(32rem,calc(100%-1.5rem))] items-start gap-2 rounded-lg bg-surface p-2.5 ps-3 shadow-pop transition-[opacity,translate] duration-150 starting:translate-y-1 starting:opacity-0"
      role="alert"
    >
      <BaseIcon name="alert" class="mt-0.5 text-danger" />
      <button
        type="button"
        class="min-w-0 flex-1 text-start"
        @click="openPanel('events')"
      >
        <span class="block font-medium text-ink">This story hit an error</span>
        <span class="line-clamp-2 font-mono text-xs break-words text-ink-2">
          {{ visibleError.payload }}
        </span>
      </button>
      <button
        type="button"
        class="grid size-6 shrink-0 place-items-center rounded-lg text-ink-2 hover:bg-hover hover:text-ink"
        aria-label="Dismiss"
        @click="dismissedErrorId = visibleError.id"
      >
        <BaseIcon name="close" />
      </button>
    </div>
  </section>
</template>
