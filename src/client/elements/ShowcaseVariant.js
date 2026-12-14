export const SELECT_EVENT = 'showcase:select';

const VARIANT_STYLES = `
:host {
  display: block;
  max-width: 100%;
  box-sizing: border-box;
}
.chrome {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0 2px 10px;
  font: 500 12px/16px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  letter-spacing: 0.01em;
}
button {
  all: unset;
  box-sizing: border-box;
  cursor: pointer;
  border-radius: 4px;
  color: var(--showcase-muted);
}
button:hover {
  color: var(--showcase-strong);
}
button:focus-visible {
  outline: 2px solid var(--showcase-accent);
  outline-offset: 2px;
}
.label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.open {
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  opacity: 0;
  transition: opacity 120ms ease;
}
:host(:hover) .open,
.open:focus-visible {
  opacity: 1;
}
.frame {
  border-radius: 8px;
  background: var(--showcase-page, Canvas);
  box-shadow: var(--showcase-sheet-shadow);
  overflow: clip;
  transition: box-shadow 140ms ease;
}
:host([selected]) .label {
  color: var(--showcase-strong);
}
:host([selected]) .frame {
  box-shadow:
    0 0 0 2px var(--showcase-accent),
    var(--showcase-sheet-shadow);
}
:host([padded]) .frame {
  padding: 20px;
}
.empty {
  margin: 0;
  padding: 20px;
  font: 13px/20px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  color: var(--showcase-muted);
  animation: showcase-appear 160ms 400ms both;
}
:host([padded]) .empty {
  padding: 0;
}
.empty[hidden],
:host([opened]) .empty {
  display: none;
}
@keyframes showcase-appear {
  from {
    opacity: 0;
  }
}
:host([solo]) .chrome {
  display: none;
}
:host([solo]) .frame {
  border-radius: 0;
  background: none;
  box-shadow: none;
  overflow: visible;
}
@media (prefers-reduced-motion: reduce) {
  .open,
  .frame {
    transition: none;
  }
  .empty {
    animation: none;
  }
}
`;

const OPEN_ICON = `<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 1.5h3.5V5M10.5 1.5 6.5 5.5M5 10.5H1.5V7M1.5 10.5l4-4"/></svg>`;

export default class ShowcaseVariant extends HTMLElement {
  static observedAttributes = ['label'];

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${VARIANT_STYLES}</style>
<div class="chrome">
  <button class="label" type="button"></button>
  <button class="open" type="button" aria-label="Open this variant on its own" title="Open on its own">${OPEN_ICON}</button>
</div>
<div class="frame">
  <div class="content"><slot></slot></div>
  <p class="empty" hidden>Nothing visible yet. It may be closed or waiting for content.</p>
</div>`;
    const empty = root.querySelector('.empty');
    const content = root.querySelector('.content');
    const hasBox = element => element.getBoundingClientRect().height > 0;
    const refresh = () => {
      const isBlank =
        content.offsetHeight === 0 &&
        ![...this.querySelectorAll('*')].some(hasBox);
      empty.hidden = !isBlank;
    };
    const mutations = new MutationObserver(refresh);
    new ResizeObserver(() => {
      refresh();
      if (content.offsetHeight > 0) {
        mutations.disconnect();
        return;
      }
      mutations.observe(this, {
        childList: true,
        subtree: true,
        attributes: true,
      });
    }).observe(content);
    root
      .querySelector('.label')
      .addEventListener('click', () => this.select(false));
    root
      .querySelector('.open')
      .addEventListener('click', () => this.select(true));
  }

  attributeChangedCallback() {
    this.shadowRoot.querySelector('.label').textContent =
      this.getAttribute('label') ?? '';
  }

  select(solo) {
    this.dispatchEvent(
      new CustomEvent(SELECT_EVENT, {
        bubbles: true,
        composed: true,
        detail: { variantId: this.getAttribute('variant-id'), solo },
      })
    );
  }
}
