<script setup>
import { computed, onMounted, watch } from 'vue';
import EmptyState from './EmptyState.vue';
import {
  config,
  highlightNode,
  mode,
  runA11y,
  selectedVariantId,
  state,
} from '../store.js';

const IMPACT_CLASSES = {
  critical: 'bg-danger-soft text-danger',
  serious: 'bg-danger-soft text-danger',
  moderate: 'bg-raised text-warn',
  minor: 'bg-raised text-ink-2',
};

const result = computed(() => state.a11y.result);
const violations = computed(() => result.value?.violations ?? []);
const isRunning = computed(() => state.a11y.status === 'running');

function runWhenReady() {
  if (config.a11y && state.rendered) runA11y();
}

onMounted(runWhenReady);

watch(
  () => [state.rendered?.storyId, selectedVariantId.value, mode.value],
  runWhenReady
);
</script>

<template>
  <EmptyState
    v-if="!config.a11y"
    icon="person"
    title="Accessibility checks are off"
  >
    Install <code class="font-mono text-xs">axe-core</code> in your project and
    restart to check each story as you open it.
  </EmptyState>
  <div v-else>
    <div class="flex h-10 items-center justify-between gap-2 ps-3.5 pe-2">
      <span class="truncate text-xs text-ink-2" aria-live="polite">
        <template v-if="isRunning">Checking…</template>
        <template v-else-if="result?.error">Could not run the check</template>
        <template v-else-if="violations.length">
          {{ violations.length }}
          {{ violations.length === 1 ? 'issue' : 'issues' }} found
        </template>
        <template v-else-if="result">
          No issues in {{ result.passes }} checks
        </template>
      </span>
      <button
        type="button"
        class="shrink-0 rounded-md px-2 py-1 text-xs text-ink-2 hover:bg-hover hover:text-ink disabled:opacity-50"
        :disabled="isRunning"
        @click="runA11y"
      >
        Check again
      </button>
    </div>

    <p v-if="result?.error" class="px-3 font-mono text-xs text-danger">
      {{ result.error }}
    </p>

    <ol v-if="violations.length" @mouseleave="highlightNode(null)">
      <li
        v-for="violation in violations"
        :key="violation.id"
        class="border-t border-line px-3 py-2.5"
      >
        <div class="flex items-start gap-2">
          <span
            class="mt-0.5 shrink-0 rounded px-1.5 text-2xs font-medium"
            :class="IMPACT_CLASSES[violation.impact]"
          >
            {{ violation.impact }}
          </span>
          <a
            class="font-medium text-ink underline decoration-line-strong underline-offset-2 hover:decoration-ink-2"
            target="_blank"
            rel="noopener noreferrer"
            :href="violation.helpUrl"
          >
            {{ violation.help }}
          </a>
        </div>
        <ul class="mt-1.5 space-y-0.5">
          <li v-for="node in violation.nodes" :key="node.selector">
            <button
              type="button"
              class="w-full truncate rounded px-1.5 py-0.5 text-start font-mono text-xs text-ink-2 hover:bg-hover hover:text-ink"
              :title="node.summary"
              @mouseenter="highlightNode(node.selector)"
              @focus="highlightNode(node.selector)"
              @click="highlightNode(node.selector)"
            >
              {{ node.selector }}
            </button>
          </li>
        </ul>
      </li>
    </ol>
  </div>
</template>
