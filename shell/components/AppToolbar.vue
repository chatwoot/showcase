<script setup>
import { computed } from 'vue';
import BaseIcon from './BaseIcon.vue';
import IconButton from './IconButton.vue';
import MenuItem from './MenuItem.vue';
import PopMenu from './PopMenu.vue';
import {
  currentStory,
  isSidebarOpen,
  openStory,
  state,
  toggleSidebar,
  variants,
} from '../store.js';
import { pathSegments } from '../tree.js';

const segments = computed(() =>
  currentStory.value ? pathSegments(currentStory.value) : []
);

const pickedVariant = computed(
  () =>
    variants.value.find(variant => variant.id === state.route.variantId) ?? null
);

const variantLabel = computed(() =>
  pickedVariant.value
    ? pickedVariant.value.title
    : `${variants.value.length} variants`
);

function pickVariant(variantId, close) {
  openStory(currentStory.value.id, variantId);
  close();
}
</script>

<template>
  <header
    class="flex h-11 min-w-0 items-center gap-1 border-b border-line bg-surface px-2"
  >
    <IconButton
      icon="sidebar"
      label="Sidebar"
      shortcut="S"
      tip-side="start"
      :pressed="isSidebarOpen"
      @click="toggleSidebar"
    />
    <nav
      class="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden ps-1.5 pe-2 text-ui"
      aria-label="Current story"
    >
      <template v-for="(segment, index) in segments" :key="index">
        <span v-if="index" class="text-ink-3 max-@2xl:hidden">/</span>
        <span
          class="truncate"
          :class="
            index === segments.length - 1
              ? 'shrink-0 text-sm font-semibold tracking-tight text-ink'
              : 'min-w-0 shrink-[100] text-ink-2 max-@2xl:hidden'
          "
        >
          {{ segment }}
        </span>
      </template>
    </nav>
    <PopMenu v-if="currentStory && variants.length > 1">
      <template #trigger="{ toggle, isOpen }">
        <button
          type="button"
          class="flex h-7 max-w-48 shrink-0 items-center gap-1 rounded-lg ps-2 pe-1.5 text-xs font-medium transition-colors hover:bg-hover hover:text-ink pointer-coarse:h-9"
          :class="pickedVariant ? 'bg-accent-soft text-ink' : 'text-ink-2'"
          aria-haspopup="menu"
          aria-label="Variant"
          :aria-expanded="isOpen"
          @click="toggle"
        >
          <span class="truncate">{{ variantLabel }}</span>
          <BaseIcon name="chevron" class="size-3 shrink-0 rotate-90" />
        </button>
      </template>
      <template #default="{ close }">
        <MenuItem
          label="All variants"
          :checked="!pickedVariant"
          @click="pickVariant(null, close)"
        />
        <MenuItem
          v-for="variant in variants"
          :key="variant.id"
          :label="variant.title"
          :checked="variant.id === pickedVariant?.id"
          @click="pickVariant(variant.id, close)"
        />
      </template>
    </PopMenu>
  </header>
</template>
