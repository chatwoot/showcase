<script setup>
import { computed } from 'vue';
import BaseIcon from './BaseIcon.vue';
import IconButton from './IconButton.vue';
import MenuItem from './MenuItem.vue';
import PopMenu from './PopMenu.vue';
import SegmentedControl from './SegmentedControl.vue';
import {
  config,
  globals,
  isPanelOpen,
  mode,
  reloadSandbox,
  setMode,
  settings,
  standaloneUrl,
  toggleDirection,
  toggleOutline,
  togglePanel,
  toggleTheme,
} from '../store.js';

const MODE_OPTIONS = [
  { value: 'grid', label: 'Grid', icon: 'grid', tip: 'All variants   G' },
  { value: 'solo', label: 'Solo', icon: 'solo', tip: 'One variant   G' },
];

const viewportLabel = computed(() =>
  settings.viewport
    ? `${settings.viewport.width} × ${settings.viewport.height}`
    : 'Fit'
);

function chooseViewport(preset, close) {
  settings.viewport = preset
    ? { id: preset.id, width: preset.width, height: preset.height }
    : null;
  close();
}

function chooseBackground(color, close) {
  settings.background = color;
  close();
}

function chooseGlobal(id, value, close) {
  settings.globals = { ...settings.globals, [id]: value };
  close();
}

function openStandalone() {
  window.open(standaloneUrl(), '_blank', 'noopener');
}
</script>

<template>
  <div
    class="flex h-11 min-w-0 items-center gap-1 border-b border-line bg-surface px-2 max-md:justify-between max-md:border-t max-md:border-b-0 max-md:overflow-x-auto max-md:[scrollbar-width:none]"
    role="toolbar"
    aria-label="Preview tools"
  >
    <SegmentedControl
      label="Layout"
      :options="MODE_OPTIONS"
      :model-value="mode"
      @update:model-value="setMode"
    />

    <PopMenu>
      <template #trigger="{ toggle, isOpen }">
        <button
          type="button"
          class="flex h-7 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-medium tabular-nums transition-colors hover:bg-hover hover:text-ink pointer-coarse:h-9"
          :class="settings.viewport ? 'bg-accent-soft text-ink' : 'text-ink-2'"
          aria-haspopup="menu"
          aria-label="Preview size"
          :aria-expanded="isOpen"
          @click="toggle"
        >
          <BaseIcon name="viewport" />
          <span class="max-@2xl:hidden">{{ viewportLabel }}</span>
        </button>
      </template>
      <template #default="{ close }">
        <MenuItem
          label="Fit to window"
          :checked="!settings.viewport"
          @click="chooseViewport(null, close)"
        />
        <MenuItem
          v-for="preset in config.viewports"
          :key="preset.id"
          :label="preset.label"
          :hint="`${preset.width} × ${preset.height}`"
          :checked="settings.viewport?.id === preset.id"
          @click="chooseViewport(preset, close)"
        />
      </template>
    </PopMenu>

    <span class="mx-0.5 h-4 w-px shrink-0 bg-line" />

    <IconButton
      :icon="settings.theme === 'dark' ? 'moon' : 'sun'"
      :label="settings.theme === 'dark' ? 'Dark theme' : 'Light theme'"
      shortcut="T"
      @click="toggleTheme"
    />
    <IconButton
      class="md:max-@md:hidden"
      icon="direction"
      label="Right to left"
      shortcut="D"
      :pressed="settings.dir === 'rtl'"
      @click="toggleDirection"
    />
    <IconButton
      class="md:max-@md:hidden"
      icon="outline"
      label="Element outlines"
      shortcut="O"
      :pressed="settings.outline === 'on'"
      @click="toggleOutline"
    />

    <PopMenu class="md:max-@xl:hidden">
      <template #trigger="{ toggle, isOpen }">
        <IconButton
          icon="background"
          label="Background"
          aria-haspopup="menu"
          :aria-expanded="isOpen"
          :pressed="Boolean(settings.background) || undefined"
          @click="toggle"
        />
      </template>
      <template #default="{ close }">
        <MenuItem
          label="Story default"
          :checked="!settings.background"
          @click="chooseBackground('', close)"
        />
        <MenuItem
          v-for="background in config.backgrounds"
          :key="background.id"
          :label="background.label"
          :swatch="background.color"
          :checked="settings.background === background.color"
          @click="chooseBackground(background.color, close)"
        />
      </template>
    </PopMenu>

    <PopMenu
      v-for="item in config.globals"
      :key="item.id"
      class="md:max-@3xl:hidden"
    >
      <template #trigger="{ toggle, isOpen }">
        <button
          type="button"
          class="flex h-7 shrink-0 items-center gap-1 rounded-lg px-2 text-xs whitespace-nowrap text-ink-2 transition-colors hover:bg-hover hover:text-ink pointer-coarse:h-9"
          aria-haspopup="menu"
          :aria-expanded="isOpen"
          @click="toggle"
        >
          {{ item.label }}
          <span class="font-medium text-ink">{{ globals[item.id] }}</span>
        </button>
      </template>
      <template #default="{ close }">
        <MenuItem
          v-for="option in item.options"
          :key="option"
          :label="option"
          :checked="globals[item.id] === option"
          @click="chooseGlobal(item.id, option, close)"
        />
      </template>
    </PopMenu>

    <span class="mx-0.5 h-4 w-px shrink-0 bg-line md:max-@md:hidden" />

    <IconButton
      class="md:max-@xl:hidden"
      icon="reload"
      label="Reload preview"
      shortcut="R"
      @click="reloadSandbox"
    />
    <IconButton
      class="md:max-@md:hidden"
      icon="external"
      label="Open in a new tab"
      tip-side="end"
      @click="openStandalone"
    />
    <IconButton
      icon="panel"
      label="Panel"
      shortcut="P"
      tip-side="end"
      :pressed="isPanelOpen"
      @click="togglePanel"
    />
  </div>
</template>
