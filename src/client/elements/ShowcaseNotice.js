const NOTICE_STYLES = `
:host {
  display: block;
  max-width: 440px;
  font: 13px/20px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  color: var(--showcase-muted);
  text-align: start;
}
p,
ul {
  margin: 0;
  padding: 0;
}
.heading {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: var(--showcase-strong);
}
.detail {
  margin-top: 6px;
  font: 12px/18px ui-monospace, SFMono-Regular, Menlo, monospace;
  overflow-wrap: anywhere;
}
.needs {
  margin-top: 14px;
}
.needs ul {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
  list-style: none;
}
.needs li {
  padding: 1px 8px;
  border-radius: 6px;
  box-shadow: 0 0 0 1px color-mix(in srgb, currentColor 24%, transparent);
  font: 12px/20px ui-monospace, SFMono-Regular, Menlo, monospace;
}
.needs b {
  font-weight: 500;
  color: var(--showcase-strong);
}
.hint {
  margin-top: 14px;
}
[hidden] {
  display: none;
}
`;

const NOTICE_ICON = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="2.6 2.6" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="3"/></svg>`;

export default class ShowcaseNotice extends HTMLElement {
  static observedAttributes = ['detail', 'needs'];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML =
      `<style>${NOTICE_STYLES}</style>
<p class="heading">${NOTICE_ICON}Can't render on its own yet</p>
<p class="detail"></p>
<div class="needs"><p>Required props</p><ul></ul></div>
<p class="hint">Set its props in Controls, or write a story that gives it what it needs.</p>`;
  }

  attributeChangedCallback() {
    const root = this.shadowRoot;
    const needs = (this.getAttribute('needs') ?? '').split(',').filter(Boolean);
    root.querySelector('.detail').textContent =
      this.getAttribute('detail') ?? '';
    root.querySelector('.needs').hidden = !needs.length;
    root.querySelector('.needs ul').replaceChildren(
      ...needs.map(need => {
        const [name, type = ''] = need.split(':');
        const item = document.createElement('li');
        const label = document.createElement('b');
        label.textContent = name;
        item.append(label, type ? ` ${type}` : '');
        return item;
      })
    );
  }
}
