<script setup>
import EmptyState from './EmptyState.vue';
import { clearEvents, state } from '../store.js';

const PAYLOAD_CLASS =
  'mt-1 overflow-x-auto rounded-md bg-raised p-2 font-mono text-xs text-ink';

const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function preview(payload) {
  if (payload === undefined) return '';
  return typeof payload === 'string' ? payload : JSON.stringify(payload);
}

function isExpandable(payload) {
  return typeof payload === 'object' && payload !== null;
}

function formatPayload(payload) {
  return JSON.stringify(payload, null, 2);
}
</script>

<template>
  <EmptyState v-if="!state.events.length" icon="pulse" title="No events yet">
    Events a component emits are listed here. Log your own from a story with
    <code class="font-mono text-xs">logEvent('name', payload)</code>.
  </EmptyState>
  <div v-else>
    <div class="flex h-10 items-center justify-between ps-3.5 pe-2">
      <span class="text-xs text-ink-2">Newest first</span>
      <button
        type="button"
        class="rounded-md px-2 py-1 text-xs text-ink-2 hover:bg-hover hover:text-ink"
        @click="clearEvents"
      >
        Clear
      </button>
    </div>
    <ol>
      <li
        v-for="entry in state.events"
        :key="entry.id"
        class="border-t border-line px-3 py-2"
      >
        <div class="flex items-baseline gap-2">
          <span
            class="font-mono text-xs font-medium"
            :class="entry.kind === 'error' ? 'text-danger' : 'text-ink'"
          >
            {{ entry.name }}
          </span>
          <span class="ms-auto text-2xs text-ink-3 tabular-nums">
            {{ timeFormat.format(entry.time) }}
          </span>
        </div>
        <details v-if="isExpandable(entry.payload)" class="mt-1">
          <summary
            class="cursor-pointer truncate font-mono text-xs text-ink-2 marker:text-ink-3"
          >
            {{ preview(entry.payload) }}
          </summary>
          <pre :class="PAYLOAD_CLASS">{{ formatPayload(entry.payload) }}</pre>
        </details>
        <p
          v-else-if="preview(entry.payload)"
          class="mt-1 font-mono text-xs break-words text-ink-2"
        >
          {{ preview(entry.payload) }}
        </p>
      </li>
    </ol>
  </div>
</template>
