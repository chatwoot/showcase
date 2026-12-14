<script setup>
import { computed } from 'vue';
import A11yPanel from './A11yPanel.vue';
import ControlsPanel from './ControlsPanel.vue';
import DocsPanel from './DocsPanel.vue';
import EventsPanel from './EventsPanel.vue';
import SourcePanel from './SourcePanel.vue';
import { screen, settings, state } from '../store.js';

const PANELS = {
  controls: ControlsPanel,
  events: EventsPanel,
  source: SourcePanel,
  docs: DocsPanel,
  a11y: A11yPanel,
};

const tabs = computed(() => [
  { id: 'controls', label: 'Controls' },
  { id: 'events', label: 'Events', count: state.events.length },
  { id: 'source', label: 'Source' },
  { id: 'docs', label: 'Docs' },
  {
    id: 'a11y',
    label: 'Accessibility',
    count: state.a11y.result?.violations?.length ?? 0,
  },
]);
</script>

<template>
  <aside
    class="flex min-h-0 shrink-0 flex-col overflow-hidden bg-surface transition-[opacity,translate] duration-150 starting:opacity-0 max-md:starting:translate-y-3 md:starting:translate-x-2"
    :class="
      screen.panelDocks
        ? 'w-(--panel-width) border-s border-line'
        : 'absolute z-40 shadow-pop max-md:inset-x-0 max-md:bottom-0 max-md:h-[62dvh] max-md:rounded-t-xl md:inset-y-0 md:end-0 md:w-96'
    "
    aria-label="Details"
  >
    <div
      role="tablist"
      class="flex h-11 shrink-0 items-stretch gap-4 overflow-x-auto border-b border-line px-3.5 [scrollbar-width:none]"
    >
      <button
        v-for="tab in tabs"
        :id="`tab-${tab.id}`"
        :key="tab.id"
        type="button"
        role="tab"
        class="relative flex shrink-0 items-center gap-1.5 text-ui transition-colors"
        :class="
          settings.tab === tab.id
            ? 'font-medium text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-accent'
            : 'text-ink-2 hover:text-ink'
        "
        :aria-selected="settings.tab === tab.id"
        @click="settings.tab = tab.id"
      >
        {{ tab.label }}
        <span
          v-if="tab.count"
          class="text-2xs font-normal text-ink-3 tabular-nums"
        >
          {{ tab.count }}
        </span>
      </button>
    </div>
    <div
      role="tabpanel"
      class="min-h-0 flex-1 overflow-y-auto"
      :aria-labelledby="`tab-${settings.tab}`"
    >
      <component :is="PANELS[settings.tab]" />
    </div>
  </aside>
</template>
