import {
  openSidebar,
  reloadSandbox,
  state,
  stepStory,
  stepVariant,
  toggleDirection,
  toggleFocusMode,
  toggleMode,
  toggleOutline,
  togglePanel,
  toggleSidebar,
  toggleTheme,
} from './store.js';

function openSearch() {
  openSidebar();
  state.searchRequests += 1;
}

export const SHORTCUTS = [
  { key: '/', label: 'Search stories', run: openSearch },
  { key: 'j', label: 'Next story', run: () => stepStory(1) },
  { key: 'k', label: 'Previous story', run: () => stepStory(-1) },
  { key: ']', label: 'Next variant', run: () => stepVariant(1) },
  { key: '[', label: 'Previous variant', run: () => stepVariant(-1) },
  { key: 'g', label: 'Switch between grid and solo', run: toggleMode },
  { key: 't', label: 'Switch light and dark theme', run: toggleTheme },
  { key: 'd', label: 'Switch text direction', run: toggleDirection },
  { key: 'o', label: 'Show element outlines', run: toggleOutline },
  { key: 's', label: 'Show or hide the sidebar', run: toggleSidebar },
  { key: 'p', label: 'Show or hide the panel', run: togglePanel },
  { key: 'f', label: 'Focus on the preview', run: toggleFocusMode },
  { key: 'r', label: 'Reload the preview', run: reloadSandbox },
  {
    key: '?',
    label: 'Show keyboard shortcuts',
    run: () => {
      state.shortcutsOpen = true;
    },
  },
];

const EDITABLE = 'input, textarea, select, [contenteditable]';

export function handleShortcut(event) {
  const isSearchChord =
    (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
  if (isSearchChord) {
    event.preventDefault();
    openSearch();
    return;
  }
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.target.closest?.(EDITABLE)) return;
  const shortcut = SHORTCUTS.find(item => item.key === event.key.toLowerCase());
  if (!shortcut) return;
  event.preventDefault();
  shortcut.run();
}
