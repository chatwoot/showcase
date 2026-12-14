<script setup>
import { computed } from 'vue';
import ControlField from './ControlField.vue';
import EmptyState from './EmptyState.vue';
import { panelVariant, resetControls, setControl } from '../store.js';

const controls = computed(() => panelVariant.value?.controls ?? []);
</script>

<template>
  <EmptyState
    v-if="!controls.length"
    icon="sliders"
    title="Nothing to adjust here"
  >
    Give a variant a <code class="font-mono text-xs">:component</code> or an
    <code class="font-mono text-xs">:init-state</code> and its props appear as
    live controls.
  </EmptyState>
  <div v-else class="pb-3">
    <div class="flex h-10 items-center justify-between ps-3.5 pe-2">
      <span class="truncate text-xs text-ink-2">{{ panelVariant.title }}</span>
      <button
        type="button"
        class="rounded-md px-2 py-1 text-xs text-ink-2 hover:bg-hover hover:text-ink"
        @click="resetControls"
      >
        Reset
      </button>
    </div>
    <ControlField
      v-for="control in controls"
      :key="`${panelVariant.id}:${control.key}:${control.type}`"
      :control="control"
      :value="panelVariant.state[control.key]"
      @change="setControl(control.key, $event)"
    />
  </div>
</template>
