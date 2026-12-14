import { uniqueSlug } from './slug.js';

export const PLAYGROUND_TITLE = 'Playground';
export const IMPLICIT_VARIANT_TITLE = 'default';

export function variantSlug(title, index, taken) {
  return uniqueSlug(title ?? '', taken, `variant-${index + 1}`);
}
