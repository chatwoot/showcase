<script setup>
import { onBeforeUnmount, onMounted } from 'vue';
import AppSidebar from './components/AppSidebar.vue';
import AppToolbar from './components/AppToolbar.vue';
import PaneResizer from './components/PaneResizer.vue';
import PreviewCanvas from './components/PreviewCanvas.vue';
import ShortcutsDialog from './components/ShortcutsDialog.vue';
import SidePanel from './components/SidePanel.vue';
import ToolDock from './components/ToolDock.vue';
import { handleShortcut } from './shortcuts.js';
import {
  connectLiveUpdates,
  isPanelOpen,
  isSidebarOpen,
  loadManifest,
  screen,
  settings,
  state,
} from './store.js';

const SIDEBAR_WIDTH = { min: 208, max: 440 };
const PANEL_WIDTH = { min: 280, max: 640 };

onMounted(() => {
  window.addEventListener('keydown', handleShortcut);
  loadManifest();
  connectLiveUpdates();
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleShortcut);
});
</script>

<template>
  <div
    class="relative flex h-dvh overflow-clip bg-surface"
    :style="{
      '--sidebar-width': `${settings.sidebarWidth}px`,
      '--panel-width': `${settings.panelWidth}px`,
    }"
  >
    <button
      v-if="state.drawer"
      type="button"
      aria-label="Close"
      class="absolute inset-0 z-30 cursor-default bg-ink/25 transition-opacity duration-150 starting:opacity-0"
      @click="state.drawer = null"
    />
    <template v-if="isSidebarOpen">
      <AppSidebar />
      <PaneResizer
        v-if="screen.sidebarDocks"
        v-model="settings.sidebarWidth"
        side="end"
        label="Resize sidebar"
        :min="SIDEBAR_WIDTH.min"
        :max="SIDEBAR_WIDTH.max"
      />
    </template>
    <main
      class="@container grid min-w-0 flex-1 grid-cols-[minmax(9rem,1fr)_minmax(0,auto)] grid-rows-[auto_minmax(0,1fr)] max-md:grid-cols-1 max-md:grid-rows-[auto_minmax(0,1fr)_auto]"
    >
      <AppToolbar class="col-start-1 row-start-1" />
      <ToolDock class="max-md:row-start-3 md:col-start-2 md:row-start-1" />
      <PreviewCanvas class="row-start-2 md:col-span-2" />
    </main>
    <template v-if="isPanelOpen">
      <PaneResizer
        v-if="screen.panelDocks"
        v-model="settings.panelWidth"
        side="start"
        label="Resize panel"
        :min="PANEL_WIDTH.min"
        :max="PANEL_WIDTH.max"
      />
      <SidePanel />
    </template>
    <ShortcutsDialog />
  </div>
</template>
