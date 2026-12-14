<script setup>
import { computed, ref } from 'vue';
import EmptyState from './EmptyState.vue';
import { highlightMarkup } from '../highlight.js';
import { currentStory, panelVariant, state } from '../store.js';

const COPIED_LABEL_DURATION = 1500;
const TOKEN_CLASSES = {
  tag: 'text-code-tag',
  attribute: 'text-code-attribute',
  value: 'text-code-value',
  comment: 'text-code-comment italic',
  punctuation: 'text-ink-3',
  text: '',
};

const isCopied = ref(false);

const source = computed(() => {
  const variant = panelVariant.value;
  if (!variant) return '';
  return variant.source || state.meta?.variants[variant.id] || '';
});

const tokens = computed(() => highlightMarkup(source.value));

async function copy() {
  await navigator.clipboard.writeText(source.value);
  isCopied.value = true;
  setTimeout(() => {
    isCopied.value = false;
  }, COPIED_LABEL_DURATION);
}
</script>

<template>
  <EmptyState v-if="!source" icon="code" title="No source to show">
    This variant is built at runtime, so there is no markup to copy.
  </EmptyState>
  <div v-else>
    <div class="flex h-10 items-center justify-between gap-2 ps-3.5 pe-2">
      <span class="truncate font-mono text-xs text-ink-3" dir="rtl">
        {{ currentStory.file }}
      </span>
      <button
        type="button"
        class="shrink-0 rounded-md px-2 py-1 text-xs text-ink-2 hover:bg-hover hover:text-ink"
        @click="copy"
      >
        {{ isCopied ? 'Copied' : 'Copy' }}
      </button>
    </div>
    <pre
      class="overflow-x-auto px-3 pb-4 font-mono text-xs leading-5 text-ink"
    ><code><span v-for="(token, index) in tokens" :key="index" :class="TOKEN_CLASSES[token.type]">{{ token.text }}</span></code></pre>
  </div>
</template>
