const STORY_STYLES = `
:host {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 32px 28px;
  padding: 28px;
  box-sizing: border-box;
}
:host([mode='solo']) {
  display: block;
  padding: 0;
}
@media (max-width: 480px) {
  :host {
    gap: 24px 16px;
    padding: 16px;
  }
}
`;

export default class ShowcaseStory extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML =
      `<style>${STORY_STYLES}</style><slot></slot>`;
  }
}
