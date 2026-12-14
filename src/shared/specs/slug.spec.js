import { describe, expect, it } from 'vitest';
import { slugify, titleFromName, uniqueSlug } from '../slug.js';

describe('slugify', () => {
  it('turns a story title into a URL-safe id', () => {
    expect(slugify('Components/Message Bubbles/Bubbles')).toBe(
      'components-message-bubbles-bubbles'
    );
  });

  it('strips accents and surrounding punctuation', () => {
    expect(slugify('  Crème Brûlée!  ')).toBe('creme-brulee');
  });
});

describe('uniqueSlug', () => {
  it('numbers repeated titles in order', () => {
    const taken = new Set();
    expect(uniqueSlug('Default', taken, 'variant-1')).toBe('default');
    expect(uniqueSlug('Default', taken, 'variant-2')).toBe('default-2');
    expect(uniqueSlug('Default', taken, 'variant-3')).toBe('default-3');
  });

  it('uses the fallback when a title has no Latin characters', () => {
    expect(uniqueSlug('مرحبا', new Set(), 'variant-4')).toBe('variant-4');
  });
});

describe('titleFromName', () => {
  it('splits an export name into words', () => {
    expect(titleFromName('WithLeadingIcon')).toBe('With Leading Icon');
    expect(titleFromName('text-field')).toBe('Text field');
  });
});
