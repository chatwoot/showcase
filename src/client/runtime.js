import { highlight, runA11y } from './a11y.js';
import { createBridge, toPlain } from './bridge.js';
import { defineElements, SELECT_EVENT } from './elements/index.js';
import { EVENT_NAME } from './index.js';
import { mount } from './mount.js';
import { createStore } from './store.js';

const AUTO_MODE = 'auto';
const BROWSER_NOTICE = /^ResizeObserver loop/;

const DEFAULT_GLOBALS = {
  theme: 'light',
  dir: 'ltr',
  background: '',
  outline: 'off',
};

const CHROME_STYLES = `
:root {
  --showcase-muted: #5a5f69;
  --showcase-strong: #1c2024;
  --showcase-danger: #c62a2f;
  --showcase-sheet-shadow:
    0 0 0 1px rgb(28 32 36 / 0.07), 0 1px 2px rgb(28 32 36 / 0.05),
    0 10px 24px -14px rgb(28 32 36 / 0.16);
}
:root[data-showcase-theme='dark'] {
  --showcase-muted: #b0b4ba;
  --showcase-strong: #edeef0;
  --showcase-danger: #ff9592;
  --showcase-sheet-shadow:
    0 0 0 1px rgb(255 255 255 / 0.08), 0 12px 32px -14px rgb(0 0 0 / 0.8);
}
:root[data-showcase-mode='grid'],
:root[data-showcase-mode='grid'] body {
  background: transparent !important;
}
:root[data-showcase-outline] #showcase-root *:not(showcase-story):not(showcase-variant) {
  outline: 1px solid color-mix(in srgb, var(--showcase-accent) 55%, transparent) !important;
  outline-offset: -1px !important;
}
[data-showcase-highlight] {
  outline: 2px solid var(--showcase-danger) !important;
  outline-offset: 2px !important;
}
.showcase-error {
  margin: 24px;
  padding: 16px;
  border-radius: 12px;
  border: 1px solid var(--showcase-danger);
  background: var(--showcase-page, Canvas);
  color: var(--showcase-danger);
  font: 13px/20px ui-monospace, SFMono-Regular, Menlo, monospace;
  white-space: pre-wrap;
  word-break: break-word;
}
`;

function ownBackground(element) {
  const color = window.getComputedStyle(element).backgroundColor;
  return color === 'rgba(0, 0, 0, 0)' || color === 'transparent' ? null : color;
}

function syncPageColor(background) {
  const html = document.documentElement;
  const mode = html.dataset.showcaseMode;
  html.dataset.showcaseMode = '';
  const own = ownBackground(document.body) ?? ownBackground(html);
  html.dataset.showcaseMode = mode;
  html.style.setProperty('--showcase-page', background || own || 'Canvas');
}

function parseHash(hash) {
  const [location = '', query = ''] = hash.replace(/^#\/?/, '').split('?');
  const [storyId, variantId] = location.split('/').map(decodeURIComponent);
  const params = new URLSearchParams(query);
  const requestedMode = params.get('mode') ?? (variantId ? 'solo' : AUTO_MODE);
  params.delete('mode');
  return {
    route: {
      storyId: storyId || null,
      variantId: variantId || null,
      mode: requestedMode === AUTO_MODE ? null : requestedMode,
    },
    globals: Object.fromEntries(params),
  };
}

function installChrome(accent) {
  const style = document.createElement('style');
  style.textContent = CHROME_STYLES;
  document.head.append(style);
  document.documentElement.style.setProperty('--showcase-accent', accent);
}

function applyGlobals(values, darkClass) {
  const html = document.documentElement;
  html.classList.toggle(darkClass, values.theme === 'dark');
  html.dataset.showcaseTheme = values.theme;
  html.style.colorScheme = values.theme;
  html.dir = values.dir;
  html.toggleAttribute('data-showcase-outline', values.outline === 'on');
  document.body.style.background = values.background;
  syncPageColor(values.background);
}

export function start({ config, setup, stories, loadAxe }) {
  const root = document.getElementById('showcase-root');
  const view = createStore({ variantId: null, mode: null });
  const globals = createStore({ ...DEFAULT_GLOBALS, ...config.globals });
  let currentStoryId = null;
  let mounted = null;
  let loadCount = 0;
  let a11yQueue = Promise.resolve();

  const bridge = createBridge();

  defineElements();
  installChrome(config.accent);
  globals.subscribe(values => applyGlobals(values, config.darkClass));

  function reportError(error) {
    console.error(error);
    bridge.post('error', { message: String(error?.message ?? error) });
  }

  function fail(error) {
    const block = document.createElement('pre');
    block.className = 'showcase-error';
    block.textContent = String(error?.stack ?? error);
    root.replaceChildren(block);
    reportError(error);
  }

  async function showStory(storyId) {
    loadCount += 1;
    const thisLoad = loadCount;
    mounted?.unmount();
    mounted = null;
    root.replaceChildren();
    if (!storyId) return;

    const story = stories[storyId];
    if (!story) {
      fail(new Error(`Story "${storyId}" was not found.`));
      return;
    }
    try {
      const module = await story.load();
      if (thisLoad !== loadCount) return;
      const element = document.createElement('div');
      root.replaceChildren(element);
      mounted = mount({
        module,
        element,
        context: {
          storyId,
          isImplicit: story.implicit,
          isAuto: story.auto,
          config,
          setup,
          view,
          globals,
          reportStory: details => {
            document.documentElement.dataset.showcaseMode = details.mode;
            syncPageColor(globals.get().background);
            bridge.post('story', { storyId, ...details });
          },
          reportError,
        },
      });
    } catch (error) {
      if (thisLoad === loadCount) fail(error);
    }
  }

  async function checkA11y() {
    try {
      bridge.post('a11y:result', await runA11y(loadAxe, root));
    } catch (error) {
      bridge.post('a11y:result', { error: String(error?.message ?? error) });
    }
  }

  function navigate(route) {
    view.set({ variantId: route.variantId, mode: route.mode });
    if (route.storyId === currentStoryId) return;
    currentStoryId = route.storyId;
    showStory(route.storyId);
  }

  function navigateFromHash() {
    const { route, globals: fromHash } = parseHash(window.location.hash);
    document.documentElement.dataset.showcaseMode = route.mode ?? 'grid';
    globals.set({ ...globals.get(), ...fromHash });
    navigate(route);
  }

  const handlers = {
    route: message => navigate(message),
    globals: message => globals.set({ ...globals.get(), ...message.values }),
    'state:set': message => {
      mounted?.setState(message.variantId, message.key, message.value);
    },
    'state:reset': message => mounted?.resetState(message.variantId),
    'a11y:run': () => {
      a11yQueue = a11yQueue.then(checkA11y);
    },
    'a11y:highlight': message => highlight(message.selector),
  };
  bridge.listen(message => handlers[message.type]?.(message));

  window.addEventListener(EVENT_NAME, event => {
    bridge.post('event', {
      name: event.detail.name,
      payload: toPlain(event.detail.payload),
    });
  });
  window.addEventListener('error', event => {
    if (BROWSER_NOTICE.test(event.message)) return;
    reportError(event.error ?? event.message);
  });
  window.addEventListener('unhandledrejection', event =>
    reportError(event.reason)
  );

  root.addEventListener(SELECT_EVENT, event => {
    const { variantId, solo } = event.detail;
    if (bridge.embedded) {
      bridge.post('select', { variantId, solo });
      return;
    }
    const mode = solo ? '?mode=solo' : '?mode=grid';
    window.location.hash = `#/${currentStoryId}/${variantId}${mode}`;
  });

  window.addEventListener('hashchange', navigateFromHash);
  navigateFromHash();
  bridge.post('ready');
}
