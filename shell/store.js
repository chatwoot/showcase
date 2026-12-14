import { computed, markRaw, reactive, watch } from 'vue';
import { ancestorKeys, buildSections, storiesInOrder } from './tree.js';

const SOURCE = 'showcase';
const STORAGE_KEY = 'showcase:settings';
const MAX_EVENTS = 200;
const AUTO_MODE = 'auto';
const { origin } = window.location;

export const config = window.showcaseConfig;

const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

const DEFAULT_SETTINGS = {
  theme: prefersDark ? 'dark' : 'light',
  dir: 'ltr',
  outline: 'off',
  background: '',
  viewport: null,
  sidebarOpen: true,
  panelOpen: true,
  sidebarWidth: 272,
  panelWidth: 372,
  tab: 'controls',
  closed: [],
  showAll: false,
  globals: {},
};

function parseRoute(hash) {
  const [storyId, variantId] = hash
    .replace(/^#\/?/, '')
    .split('/')
    .map(decodeURIComponent);
  return { storyId: storyId || null, variantId: variantId || null };
}

export const settings = reactive({
  ...DEFAULT_SETTINGS,
  ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}'),
});

export const state = reactive({
  manifest: null,
  route: parseRoute(window.location.hash),
  modeOverride: null,
  rendered: null,
  loading: false,
  meta: null,
  events: [],
  a11y: { status: 'idle', result: null },
  sandboxKey: 0,
  searchRequests: 0,
  shortcutsOpen: false,
  drawer: null,
  openSection: null,
});

const sidebarDocks = window.matchMedia('(min-width: 48rem)');
const panelDocks = window.matchMedia('(min-width: 64rem)');

export const screen = reactive({
  sidebarDocks: sidebarDocks.matches,
  panelDocks: panelDocks.matches,
});

sidebarDocks.addEventListener('change', event => {
  screen.sidebarDocks = event.matches;
});
panelDocks.addEventListener('change', event => {
  screen.panelDocks = event.matches;
});

let sandboxWindow = null;
let lastEventId = 0;
let isUserInPreview = false;
let placedStoryId = null;

export const stories = computed(() => state.manifest?.stories ?? []);

const listedStories = computed(() =>
  settings.showAll ? stories.value : stories.value.filter(story => !story.auto)
);

export const sections = computed(() =>
  buildSections(listedStories.value, state.manifest?.groups ?? [])
);

export const isSidebarOpen = computed(() =>
  screen.sidebarDocks ? settings.sidebarOpen : state.drawer === 'sidebar'
);

export const isPanelOpen = computed(() =>
  screen.panelDocks ? settings.panelOpen : state.drawer === 'panel'
);

const orderedStories = computed(() => storiesInOrder(sections.value));

export const currentStory = computed(
  () => stories.value.find(story => story.id === state.route.storyId) ?? null
);

const renderedStory = computed(() =>
  state.rendered?.storyId === state.route.storyId ? state.rendered : null
);

export const variants = computed(
  () => renderedStory.value?.variants ?? currentStory.value?.variants ?? []
);

export const mode = computed(
  () => renderedStory.value?.mode ?? state.modeOverride ?? 'grid'
);

export const selectedVariantId = computed(() =>
  renderedStory.value ? renderedStory.value.selectedId : state.route.variantId
);

export const panelVariant = computed(
  () =>
    variants.value.find(variant => variant.id === selectedVariantId.value) ??
    variants.value[0] ??
    null
);

export const globals = computed(() => ({
  theme: settings.theme,
  dir: settings.dir,
  background: settings.background,
  outline: settings.outline,
  ...Object.fromEntries(
    config.globals.map(item => [
      item.id,
      settings.globals[item.id] ?? item.default,
    ])
  ),
}));

function post(type, payload = {}) {
  sandboxWindow?.postMessage({ source: SOURCE, type, ...payload }, origin);
}

function postRoute() {
  post('route', {
    storyId: state.route.storyId,
    variantId: state.route.variantId,
    mode: state.modeOverride,
  });
}

function pushEvent(entry) {
  lastEventId += 1;
  state.events.unshift({ id: lastEventId, time: Date.now(), ...entry });
  state.events.splice(MAX_EVENTS);
}

async function loadMeta(storyId) {
  const response = await fetch(`meta/${storyId}.json`);
  const meta = response.ok ? await response.json() : null;
  if (state.route.storyId === storyId) state.meta = meta;
}

function applyRoute(route) {
  const storyChanged = route.storyId !== state.route.storyId;
  state.route = route;
  if (storyChanged) {
    state.modeOverride = null;
    state.rendered = null;
    state.meta = null;
    state.events = [];
    state.a11y = { status: 'idle', result: null };
    state.loading = Boolean(route.storyId);
    if (route.storyId) loadMeta(route.storyId);
  }
  postRoute();
}

export function openStory(storyId, variantId = null) {
  const hash = variantId ? `#/${storyId}/${variantId}` : `#/${storyId}`;
  if (window.location.hash === hash) {
    postRoute();
    return;
  }
  window.location.hash = hash;
}

export function setMode(nextMode) {
  state.modeOverride = nextMode;
  postRoute();
}

export function sandboxUrl() {
  const { storyId, variantId } = state.route;
  const params = new URLSearchParams({
    mode: state.modeOverride ?? AUTO_MODE,
    ...globals.value,
  });
  return `sandbox.html#/${storyId ?? ''}/${variantId ?? ''}?${params}`;
}

export function standaloneUrl() {
  const { storyId } = state.route;
  const variantId = selectedVariantId.value;
  const params = new URLSearchParams({ mode: mode.value, ...globals.value });
  return `sandbox.html#/${storyId}/${variantId ?? ''}?${params}`;
}

export function connectSandbox(frameWindow) {
  sandboxWindow = frameWindow;
}

function releasePreviewFocus() {
  const frame = sandboxWindow?.frameElement;
  if (!isUserInPreview && frame && document.activeElement === frame) {
    frame.blur();
  }
}

window.addEventListener('blur', () => {
  isUserInPreview = Boolean(sandboxWindow?.frameElement.matches(':hover'));
});
window.addEventListener('focus', () => {
  isUserInPreview = false;
});

export function reloadSandbox() {
  state.rendered = null;
  state.loading = Boolean(state.route.storyId);
  state.sandboxKey += 1;
}

export async function loadManifest() {
  const response = await fetch('stories.json');
  state.manifest = await response.json();
  if (currentStory.value) {
    state.loading = !renderedStory.value;
    loadMeta(currentStory.value.id);
    return;
  }
  const [firstStory] = orderedStories.value;
  if (firstStory) window.location.replace(`#/${firstStory.id}`);
}

export function connectLiveUpdates() {
  if (!config.live) return;
  const source = new EventSource('_events');
  source.onmessage = async event => {
    await loadManifest();
    if (event.data === 'reload') reloadSandbox();
  };
}

export function setControl(key, value) {
  post('state:set', { variantId: panelVariant.value.id, key, value });
}

export function resetControls() {
  post('state:reset', { variantId: panelVariant.value.id });
}

export function clearEvents() {
  state.events = [];
}

export function runA11y() {
  state.a11y = { status: 'running', result: null };
  post('a11y:run');
}

export function highlightNode(selector) {
  post('a11y:highlight', { selector });
}

export function stepStory(offset) {
  const list = orderedStories.value;
  const index = list.findIndex(story => story.id === state.route.storyId);
  const next = list[(index + offset + list.length) % list.length];
  if (next) openStory(next.id);
}

export function stepVariant(offset) {
  const list = variants.value;
  if (!list.length) return;
  const index = list.findIndex(
    variant => variant.id === selectedVariantId.value
  );
  const start = index === -1 && offset < 0 ? 0 : index;
  const next = list[(start + offset + list.length) % list.length];
  openStory(state.route.storyId, next.id);
}

export function toggleMode() {
  setMode(mode.value === 'grid' ? 'solo' : 'grid');
}

export function toggleTheme() {
  settings.theme = settings.theme === 'dark' ? 'light' : 'dark';
}

export function toggleDirection() {
  settings.dir = settings.dir === 'rtl' ? 'ltr' : 'rtl';
}

export function toggleOutline() {
  settings.outline = settings.outline === 'on' ? 'off' : 'on';
}

function toggleDrawer(name) {
  state.drawer = state.drawer === name ? null : name;
}

export function toggleSidebar() {
  if (screen.sidebarDocks) settings.sidebarOpen = !settings.sidebarOpen;
  else toggleDrawer('sidebar');
}

export function togglePanel() {
  if (screen.panelDocks) settings.panelOpen = !settings.panelOpen;
  else toggleDrawer('panel');
}

export function openSidebar() {
  if (screen.sidebarDocks) settings.sidebarOpen = true;
  else state.drawer = 'sidebar';
}

export function openPanel(tab) {
  settings.tab = tab;
  if (screen.panelDocks) settings.panelOpen = true;
  else state.drawer = 'panel';
}

export function toggleFocusMode() {
  const anyOpen = isSidebarOpen.value || isPanelOpen.value;
  state.drawer = null;
  if (screen.sidebarDocks) settings.sidebarOpen = !anyOpen;
  if (screen.panelDocks) settings.panelOpen = !anyOpen;
}

const handlers = {
  ready() {
    postRoute();
    post('globals', { values: globals.value });
  },
  story(message) {
    if (message.storyId !== state.route.storyId) return;
    state.rendered = markRaw(message);
    state.loading = false;
    releasePreviewFocus();
  },
  select({ variantId, solo }) {
    isUserInPreview = true;
    if (solo) state.modeOverride = 'solo';
    openStory(state.route.storyId, variantId);
  },
  event({ name, payload }) {
    pushEvent({ kind: 'event', name, payload });
  },
  error({ message }) {
    state.loading = false;
    pushEvent({ kind: 'error', name: 'Error', payload: message });
  },
  'a11y:result'(message) {
    state.a11y = { status: 'done', result: markRaw(message) };
  },
};

window.addEventListener('message', event => {
  if (event.origin !== origin || event.data?.source !== SOURCE) return;
  handlers[event.data.type]?.(event.data);
});

window.addEventListener('hashchange', () => {
  applyRoute(parseRoute(window.location.hash));
});

watch(globals, values => post('globals', { values }));

watch(
  () => [state.route.storyId, sections.value],
  () => {
    const { storyId } = state.route;
    if (storyId === placedStoryId) return;
    const isHidden =
      !settings.showAll &&
      stories.value.some(story => story.id === storyId && story.auto);
    if (isHidden) {
      settings.showAll = true;
      return;
    }
    const ancestors = ancestorKeys(sections.value, storyId);
    if (!ancestors) return;
    placedStoryId = storyId;
    state.openSection = ancestors.section;
    const isHiding = ancestors.folders.some(key =>
      settings.closed.includes(key)
    );
    if (isHiding) {
      settings.closed = settings.closed.filter(
        key => !ancestors.folders.includes(key)
      );
    }
  }
);

watch(
  () => state.route.storyId,
  () => {
    if (state.drawer === 'sidebar') state.drawer = null;
  }
);

watch(
  settings,
  value => localStorage.setItem(STORAGE_KEY, JSON.stringify(value)),
  { deep: true }
);

watch(
  () => settings.theme,
  theme => {
    document.documentElement.dataset.theme = theme;
  },
  { immediate: true }
);

document.documentElement.style.setProperty('--accent', config.accent);
