<script setup>
import { ref, watch } from 'vue';
import IconButton from './IconButton.vue';
import KeyCap from './KeyCap.vue';
import { SHORTCUTS } from '../shortcuts.js';
import { state } from '../store.js';

const dialog = ref(null);

watch(
  () => state.shortcutsOpen,
  isOpen => {
    if (isOpen) dialog.value.showModal();
    else dialog.value.close();
  }
);
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-lg bg-surface p-0 text-ink shadow-pop transition-[opacity,scale] duration-150 backdrop:bg-ink/25 starting:scale-95 starting:opacity-0"
    aria-labelledby="shortcuts-title"
    @close="state.shortcutsOpen = false"
    @click.self="state.shortcutsOpen = false"
  >
    <div class="flex h-11 items-center justify-between ps-4 pe-2">
      <h2 id="shortcuts-title" class="text-sm font-semibold">
        Keyboard shortcuts
      </h2>
      <IconButton
        icon="close"
        label="Close"
        tip-side="end"
        @click="state.shortcutsOpen = false"
      />
    </div>
    <dl class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 px-4 pb-4">
      <template v-for="shortcut in SHORTCUTS" :key="shortcut.key">
        <dt class="text-ink-2">{{ shortcut.label }}</dt>
        <dd class="justify-self-end">
          <KeyCap>{{ shortcut.key.toUpperCase() }}</KeyCap>
        </dd>
      </template>
    </dl>
  </dialog>
</template>
