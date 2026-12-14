import { describe, expect, it } from 'vitest';
import { highlightMarkup } from '../highlight.js';

describe('highlightMarkup', () => {
  it('splits a template into tags, attributes and values', () => {
    const tokens = highlightMarkup('<Button :label="name" disabled />');

    expect(tokens.filter(token => token.type !== 'text')).toEqual([
      { type: 'punctuation', text: '<' },
      { type: 'tag', text: 'Button' },
      { type: 'attribute', text: ':label' },
      { type: 'punctuation', text: '=' },
      { type: 'value', text: '"name"' },
      { type: 'attribute', text: 'disabled' },
      { type: 'punctuation', text: '/>' },
    ]);
  });

  it('keeps every character of the source', () => {
    const source = `<div class="a > b">
  <!-- note -->
  {{ count < 2 ? 'one' : 'many' }}
</div>`;
    const tokens = highlightMarkup(source);

    expect(tokens.map(token => token.text).join('')).toBe(source);
    expect(tokens.some(token => token.type === 'comment')).toBe(true);
  });
});
