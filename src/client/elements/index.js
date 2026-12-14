import ShowcaseNotice from './ShowcaseNotice.js';
import ShowcaseStory from './ShowcaseStory.js';
import ShowcaseVariant from './ShowcaseVariant.js';

export { SELECT_EVENT } from './ShowcaseVariant.js';

export function defineElements() {
  if (customElements.get('showcase-story')) return;
  customElements.define('showcase-story', ShowcaseStory);
  customElements.define('showcase-variant', ShowcaseVariant);
  customElements.define('showcase-notice', ShowcaseNotice);
}
