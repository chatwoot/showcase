import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createMatcher, findFiles, globToRegExp, staticBase } from '../glob.js';

describe('globToRegExp', () => {
  it('matches story files at any depth', () => {
    const pattern = globToRegExp('**/*.story.vue');
    expect(pattern.test('Button.story.vue')).toBe(true);
    expect(pattern.test('app/components/button/Button.story.vue')).toBe(true);
    expect(pattern.test('app/Button.vue')).toBe(false);
  });

  it('keeps a single star inside one folder', () => {
    const pattern = globToRegExp('src/*.story.vue');
    expect(pattern.test('src/Button.story.vue')).toBe(true);
    expect(pattern.test('src/forms/Input.story.vue')).toBe(false);
  });

  it('expands brace alternatives', () => {
    const pattern = globToRegExp('**/*.story.{vue,md}');
    expect(pattern.test('ui/Card.story.vue')).toBe(true);
    expect(pattern.test('ui/Card.story.md')).toBe(true);
    expect(pattern.test('ui/Card.story.ts')).toBe(false);
  });
});

describe('createMatcher', () => {
  it('drops paths that match an ignore pattern', () => {
    const matches = createMatcher(['**/*.story.vue'], ['**/dist/**']);
    expect(matches('src/Button.story.vue')).toBe(true);
    expect(matches('packages/ui/dist/Button.story.vue')).toBe(false);
  });
});

describe('staticBase', () => {
  it('returns the folder a pattern is rooted in', () => {
    expect(staticBase('app/javascript/**/*.story.vue')).toBe('app/javascript');
    expect(staticBase('**/*.story.vue')).toBe('');
    expect(staticBase('./src/ui/*.story.vue')).toBe('src/ui');
  });
});

describe('findFiles', () => {
  let root;

  const write = relativePath => {
    const file = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '');
  };

  beforeAll(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'showcase-glob-'));
    write('src/Button.story.vue');
    write('src/forms/Input.story.vue');
    write('src/forms/Input.vue');
    write('node_modules/pkg/Hidden.story.vue');
    write('.cache/worktrees/copy/src/Button.story.vue');
    write('dist/Built.story.vue');
  });

  afterAll(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('finds stories and skips node_modules, dot folders and ignored paths', () => {
    const files = findFiles(root, ['**/*.story.vue'], ['**/dist/**']);
    expect(files.map(file => path.relative(root, file))).toEqual([
      path.join('src', 'Button.story.vue'),
      path.join('src', 'forms', 'Input.story.vue'),
    ]);
  });

  it('only walks the folder a pattern starts in', () => {
    const files = findFiles(root, ['src/forms/**/*.story.vue']);
    expect(files).toHaveLength(1);
  });
});
