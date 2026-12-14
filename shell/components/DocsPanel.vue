<script setup>
import EmptyState from './EmptyState.vue';
import { state } from '../store.js';
</script>

<template>
  <EmptyState
    v-if="!state.meta?.docs"
    icon="book"
    title="No notes for this story"
  >
    Add a <code class="font-mono text-xs">&lt;docs lang="md"&gt;</code> block to
    the story file, or a Markdown file with the same name beside it.
  </EmptyState>
  <article v-else class="docs p-4" v-html="state.meta.docs" />
</template>
