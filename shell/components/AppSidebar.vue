<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import BaseIcon from './BaseIcon.vue';
import EmptyState from './EmptyState.vue';
import IconButton from './IconButton.vue';
import KeyCap from './KeyCap.vue';
import {
  config,
  openStory,
  screen,
  sections,
  settings,
  state,
  stories,
} from '../store.js';
import { searchRows, splitByRanges, treeRows } from '../tree.js';

const INDENTS = ['ps-3', 'ps-6', 'ps-9', 'ps-12', 'ps-15', 'ps-18'];
const ACTIVE_ROW =
  'bg-raised font-medium text-ink before:absolute before:inset-y-1.5 before:start-0 before:w-0.5 before:rounded-full before:bg-accent';
const HIT_CLASS = 'rounded-xs bg-accent-soft text-ink';
const GUIDES = ['start-4', 'start-7', 'start-10', 'start-13', 'start-16'];

const query = ref('');
const cursor = ref(0);
const searchInput = ref(null);
const list = ref(null);

const isSearching = computed(() => query.value.trim().length > 0);

const rows = computed(() => {
  if (isSearching.value) return searchRows(stories.value, query.value);
  return treeRows(sections.value, {
    closed: settings.closed,
    openSection: state.openSection,
    active: { storyId: state.route.storyId },
  });
});

const cursorRow = computed(() => rows.value[cursor.value] ?? null);

const logo = computed(() => (config.logo ? config.logo[settings.theme] : null));

const generatedCount = computed(
  () => stories.value.filter(story => story.auto).length
);

const writtenLabel = computed(() => {
  const written = stories.value.length - generatedCount.value;
  return `${written} ${written === 1 ? 'story' : 'stories'}`;
});

const generatedLabel = computed(() => {
  const action = settings.showAll ? 'Hide' : 'Show';
  return `${action} ${generatedCount.value} without a story`;
});

function isBranch(row) {
  return row.kind === 'folder' || row.kind === 'section';
}

function isSection(row) {
  return row.kind === 'section';
}

function indentOf(row) {
  return INDENTS[Math.min(row.depth ?? 0, INDENTS.length - 1)];
}

function toneOf(row) {
  if (row.active) return ACTIVE_ROW;
  if (isSection(row)) return 'font-medium text-ink hover:bg-hover';
  if (row.kind === 'story' && row.story.auto) {
    return 'text-ink-3 hover:bg-hover hover:text-ink';
  }
  return 'text-ink-2 hover:bg-hover hover:text-ink';
}

function toggleFolder(row) {
  settings.closed = settings.closed.includes(row.key)
    ? settings.closed.filter(key => key !== row.key)
    : [...settings.closed, row.key];
}

async function toggleSection(row) {
  const rowItem = () => document.getElementById(`row-${row.key}`).parentElement;
  const listTop = () => list.value.getBoundingClientRect().top;
  const offsetInView = rowItem().getBoundingClientRect().top - listTop();
  state.openSection = row.open ? null : row.key;
  await nextTick();
  const previous = rowItem().previousElementSibling;
  const naturalTop = previous
    ? previous.getBoundingClientRect().bottom - listTop() + list.value.scrollTop
    : 0;
  list.value.scrollTop = naturalTop - offsetInView;
  cursor.value = rows.value.findIndex(item => item.key === row.key);
}

function activate(row) {
  if (isSection(row)) toggleSection(row);
  else if (isBranch(row)) toggleFolder(row);
  else openStory(row.story.id, row.variantId ?? null);
}

function moveCursor(offset) {
  const count = rows.value.length;
  if (!count) return;
  cursor.value = (cursor.value + offset + count) % count;
}

function onKeydown(event) {
  const row = cursorRow.value;
  const isClosedBranch = row && isBranch(row) && !row.open;
  const isOpenBranch = row && isBranch(row) && row.open;
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    moveCursor(1);
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    moveCursor(-1);
  } else if (event.key === 'Enter' && row) {
    event.preventDefault();
    activate(row);
  } else if (event.key === 'ArrowRight' && isClosedBranch) {
    activate(row);
  } else if (event.key === 'ArrowLeft' && isOpenBranch) {
    activate(row);
  } else if (event.key === 'Escape' && isSearching.value) {
    query.value = '';
  }
}

async function showActiveRow() {
  if (isSearching.value) return;
  await nextTick();
  const index = rows.value.findIndex(row => row.active);
  if (index === -1) return;
  cursor.value = index;
  await nextTick();
  list.value
    ?.querySelector('[aria-selected="true"]')
    ?.scrollIntoView({ block: 'nearest' });
}

watch(query, () => {
  cursor.value = 0;
});

watch(
  () => [
    state.route.storyId,
    state.openSection,
    isSearching.value,
    stories.value.length,
  ],
  showActiveRow,
  { flush: 'post', immediate: true }
);

watch(cursorRow, async () => {
  await nextTick();
  list.value
    ?.querySelector('[data-cursor="true"]')
    ?.scrollIntoView({ block: 'nearest' });
});

watch(
  () => state.searchRequests,
  async () => {
    await nextTick();
    searchInput.value.focus();
    searchInput.value.select();
  },
  { flush: 'post' }
);
</script>

<template>
  <aside
    class="group/nav flex min-h-0 shrink-0 flex-col overflow-hidden bg-surface transition-[opacity,translate] duration-150 starting:-translate-x-2 starting:opacity-0"
    :class="
      screen.sidebarDocks
        ? 'w-(--sidebar-width) border-e border-line'
        : 'absolute inset-y-0 start-0 z-40 w-[min(20rem,calc(100vw-3.5rem))] shadow-pop'
    "
    aria-label="Stories"
    @keydown="onKeydown"
  >
    <div class="flex h-12 shrink-0 items-center gap-2 px-3.5">
      <img v-if="logo" class="h-5 max-w-40" alt="" :src="logo" />
      <template v-else>
        <span
          class="grid size-6 place-items-center rounded-lg bg-accent-soft text-accent"
        >
          <svg class="size-3.5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M12 2.5 21.5 12 12 21.5 2.5 12Z" />
          </svg>
        </span>
        <span class="truncate text-sm font-semibold tracking-tight">
          {{ config.title }}
        </span>
      </template>
    </div>

    <div class="flex items-center gap-1 px-2 pb-2">
      <label
        class="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line ps-2.5 pe-1.5 text-ink-3 transition-colors focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-accent pointer-coarse:h-10"
      >
        <BaseIcon name="search" />
        <input
          ref="searchInput"
          v-model="query"
          type="text"
          role="combobox"
          aria-controls="story-tree"
          aria-label="Search stories"
          autocomplete="off"
          spellcheck="false"
          placeholder="Search"
          class="min-w-0 flex-1 bg-transparent text-ui text-ink placeholder:text-ink-3 focus:outline-none pointer-coarse:text-base"
          :aria-expanded="isSearching"
          :aria-activedescendant="
            cursorRow ? `row-${cursorRow.key}` : undefined
          "
        />
        <KeyCap class="pointer-coarse:hidden">
          {{ isSearching ? 'esc' : '/' }}
        </KeyCap>
      </label>
    </div>

    <EmptyState
      v-if="state.manifest && !stories.length"
      icon="story"
      title="No stories yet"
    >
      Add a file ending in <code class="font-mono text-xs">.story.vue</code>
      next to a component and it appears here.
    </EmptyState>
    <EmptyState
      v-else-if="isSearching && !rows.length"
      icon="search"
      title="No matches"
    >
      Nothing matches “{{ query.trim() }}”. Try part of a component or variant
      name.
    </EmptyState>

    <ul
      v-else
      id="story-tree"
      ref="list"
      role="tree"
      tabindex="0"
      aria-label="Stories"
      class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3 [overflow-anchor:none] focus-visible:outline-none"
      :aria-activedescendant="cursorRow ? `row-${cursorRow.key}` : undefined"
    >
      <li
        v-for="row in rows"
        :key="row.key"
        role="none"
        :class="
          isSection(row) && row.open ? 'sticky top-0 z-10 bg-surface' : ''
        "
      >
        <div
          :id="`row-${row.key}`"
          role="treeitem"
          class="relative flex cursor-pointer items-center gap-2 rounded-lg pe-2 transition-colors select-none pointer-coarse:h-10"
          :class="[
            isSection(row) ? 'h-8 ps-3' : ['h-7.5', indentOf(row)],
            toneOf(row),
            row === cursorRow && !row.active
              ? 'group-focus-within/nav:bg-hover group-focus-within/nav:text-ink'
              : '',
          ]"
          :data-cursor="row === cursorRow"
          :aria-selected="Boolean(row.active)"
          :aria-expanded="isBranch(row) ? row.open : undefined"
          :aria-level="(row.depth ?? 0) + 1"
          @click="activate(row)"
        >
          <span
            v-for="level in row.depth ?? 0"
            :key="level"
            class="pointer-events-none absolute inset-y-0 w-px bg-line"
            :class="GUIDES[level - 1]"
          />
          <span class="min-w-0 flex-1 truncate">
            <template
              v-for="(part, index) in splitByRanges(row.label, row.ranges)"
              :key="index"
            >
              <mark v-if="part.hit" :class="HIT_CLASS">{{ part.text }}</mark>
              <template v-else>{{ part.text }}</template>
            </template>
          </span>
          <span
            v-if="row.current"
            class="size-1.5 shrink-0 rounded-full bg-accent"
          />
          <span
            v-if="row.count && !row.open"
            class="text-2xs font-normal text-ink-3 tabular-nums"
          >
            {{ row.count }}
          </span>
          <BaseIcon
            v-if="isBranch(row)"
            name="chevron"
            class="size-3.5 text-ink-3 transition-transform duration-150"
            :class="row.open ? 'rotate-90' : ''"
          />
        </div>
      </li>
    </ul>

    <div
      class="flex h-10 shrink-0 items-center justify-between border-t border-line ps-3.5 pe-1.5 text-xs text-ink-3"
    >
      <span class="flex min-w-0 items-center gap-2 tabular-nums">
        <span
          v-if="config.live"
          class="size-1.5 shrink-0 rounded-full bg-ok"
          data-tip="Updates as you save"
          data-tip-side="start"
          data-tip-above
        />
        <button
          v-if="generatedCount"
          type="button"
          class="truncate rounded-sm underline decoration-line-strong underline-offset-2 transition-colors hover:text-ink"
          @click="settings.showAll = !settings.showAll"
        >
          {{ generatedLabel }}
        </button>
        <span v-else class="truncate">{{ writtenLabel }}</span>
      </span>
      <IconButton
        class="pointer-coarse:hidden"
        icon="keyboard"
        label="Keyboard shortcuts"
        shortcut="?"
        tip-side="end"
        data-tip-above
        @click="state.shortcutsOpen = true"
      />
    </div>
  </aside>
</template>
