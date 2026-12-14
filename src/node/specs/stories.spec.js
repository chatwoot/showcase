import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as compilerSfc from 'vue/compiler-sfc';
import { createStoryIndex } from '../stories.js';

const story = (title, variants = ['Default']) => `<template>
  <Story title="${title}">
${variants.map(name => `    <Variant title="${name}"><div>${name}</div></Variant>`).join('\n')}
  </Story>
</template>`;

describe('createStoryIndex', () => {
  let root;

  const write = (relativePath, content) => {
    const file = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
    return file;
  };

  const createIndex = (groups = []) => {
    const index = createStoryIndex({
      root,
      stories: ['**/*.story.vue'],
      ignore: [],
      groups,
      compilerSfc,
    });
    index.scan();
    return index;
  };

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'showcase-index-'));
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('lists stories by title with stable ids', () => {
    write('b/Switch.story.vue', story('Components/Switch'));
    write('a/Button.story.vue', story('Components/Button', ['Basic', 'Icons']));

    const { stories } = createIndex().manifest();

    expect(stories.map(item => item.id)).toEqual([
      'components-button',
      'components-switch',
    ]);
    expect(stories[0]).toMatchObject({
      title: 'Components/Button',
      file: 'a/Button.story.vue',
      variants: [
        { id: 'basic', title: 'Basic' },
        { id: 'icons', title: 'Icons' },
      ],
    });
  });

  it('keeps ids unique when two files share a title', () => {
    write('a/Card.story.vue', story('Card'));
    write('b/Card.story.vue', story('Card'));

    const ids = createIndex()
      .manifest()
      .stories.map(item => item.id);

    expect(ids).toEqual(['card', 'card-2']);
  });

  it('falls back to the file name when a story has no title', () => {
    write(
      'ui/DatePicker.story.vue',
      '<template><Story><div /></Story></template>'
    );

    expect(createIndex().manifest().stories[0].title).toBe('Date Picker');
  });

  it('assigns groups from the story or from a matching rule', () => {
    write(
      'Intro.story.vue',
      '<template><Story title="Intro" group="top"><p /></Story></template>'
    );
    write('Button.story.vue', story('Button'));

    const groups = [
      { id: 'top', title: '' },
      { id: 'components', title: 'Components', include: () => true },
    ];
    const { stories, groups: listed } = createIndex(groups).manifest();

    expect(listed).toEqual([
      { id: 'top', title: '' },
      { id: 'components', title: 'Components' },
    ]);
    expect(stories.map(item => [item.title, item.group])).toEqual([
      ['Button', 'components'],
      ['Intro', 'top'],
    ]);
  });

  it('serves variant sources and rendered notes for one story', () => {
    write('Button.story.vue', story('Button', ['Basic']));
    write('Button.story.md', '# Button\n\nUse it for the **main** action.');

    const index = createIndex();
    const meta = index.meta('button');

    expect(meta.variants).toEqual({ basic: '<div>Basic</div>' });
    expect(meta.docs).toContain('<h1>Button</h1>');
    expect(meta.docs).toContain('<strong>main</strong>');
    expect(index.manifest().stories[0].hasDocs).toBe(true);
    expect(index.meta('missing')).toBeNull();
  });

  it('reflects edits, additions and removals', () => {
    const button = write('Button.story.vue', story('Button', ['Basic']));
    const index = createIndex();

    fs.writeFileSync(button, story('Button', ['Basic', 'Loading']));
    index.update(button);
    expect(index.manifest().stories[0].variants).toHaveLength(2);

    const card = write('Card.story.vue', story('Card'));
    expect(index.isStory(card)).toBe(true);
    index.update(card);
    expect(index.manifest().stories).toHaveLength(2);

    index.remove(button);
    expect(index.manifest().stories.map(item => item.id)).toEqual(['card']);
  });
});

describe('components without a story', () => {
  let root;

  const write = (relativePath, content = '<template><div /></template>') => {
    const file = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
    return file;
  };

  const createIndex = () => {
    const index = createStoryIndex({
      root,
      stories: ['**/*.story.vue'],
      components: ['ui/**/*.vue'],
      ignore: [],
      groups: [{ id: 'components', title: 'Components' }],
      compilerSfc,
    });
    index.scan();
    return index;
  };

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'showcase-auto-'));
    write('ui/button/Button.vue');
    write('ui/button/Button.story.vue', story('Components/Button'));
    write('ui/flag/Flag.vue');
    write('ui/flag/story/Flag.story.vue', story('Components/Flag'));
    write('ui/avatar/Avatar.vue');
    write('ui/checkout/payment/PaymentCard.vue');
    write('other/Outside.vue');
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('lists every listed component that has no story of its own', () => {
    const { stories, groups } = createIndex().manifest();
    const generated = stories.filter(item => item.auto);

    expect(generated.map(item => [item.id, item.title, item.file])).toEqual([
      ['auto-avatar', 'Avatar', 'ui/avatar/Avatar.vue'],
      [
        'auto-checkout-payment-paymentcard',
        'checkout/payment/PaymentCard',
        'ui/checkout/payment/PaymentCard.vue',
      ],
    ]);
    expect(generated[0].variants).toEqual([
      { id: 'playground', title: 'Playground' },
    ]);
    expect(groups[groups.length - 1]).toEqual({
      id: 'showcase-auto',
      title: 'Without a story',
    });
  });

  it('drops the generated entry once a story is written for the component', () => {
    const index = createIndex();
    const storyFile = write(
      'ui/avatar/Avatar.story.vue',
      story('Components/Avatar')
    );
    index.update(storyFile);

    const ids = index.manifest().stories.map(item => item.id);
    expect(ids).toContain('components-avatar');
    expect(ids).not.toContain('auto-avatar');
  });

  it('does not treat a sibling folder with the same prefix as a listed one', () => {
    write('ui-next/avatar/Avatar.story.vue', story('Avatar'));

    const index = createStoryIndex({
      root,
      stories: ['**/*.story.vue'],
      components: ['ui/**/*.vue'],
      treeBy: 'folder',
      ignore: [],
      groups: [],
      compilerSfc,
    });
    index.scan();

    expect(index.manifest().stories[0].folders).not.toContain('..');
  });

  it('can place every entry by its folder instead of its title', () => {
    write(
      'ui/message/stories/Bubbles.story.vue',
      story('Components/Message Bubbles/Bubbles')
    );
    write(
      'ui/message/stories/TextMessages.story.vue',
      story('Components/Messages/Text')
    );
    write('ui/message/bubbles/Text/Index.vue');
    write('ui/dropdown-menu/DropdownMenu.vue');
    write('widget/Availability.story.vue', story('Widget/Availability'));

    const index = createStoryIndex({
      root,
      stories: ['**/*.story.vue'],
      components: ['ui/**/*.vue'],
      treeBy: 'folder',
      ignore: [],
      groups: [{ id: 'components', title: 'Components', include: () => true }],
      compilerSfc,
    });
    index.scan();
    const { stories, groups } = index.manifest();
    const placed = Object.fromEntries(
      stories.map(item => [item.id, [...item.folders, item.label].join(' > ')])
    );

    expect(placed).toMatchObject({
      'components-button': 'Button > Button',
      'components-flag': 'Flag > Flag',
      'components-message-bubbles-bubbles': 'Message > Bubbles',
      'components-messages-text': 'Message > TextMessages',
      'auto-message-bubbles-text-index': 'Message > Bubbles > Text > Text',
      'auto-avatar': 'Avatar > Avatar',
      'auto-dropdownmenu': 'Dropdown menu > DropdownMenu',
      'auto-checkout-payment-paymentcard': 'Checkout > Payment > PaymentCard',
      'widget-availability': 'Widget > Availability',
    });
    expect(groups).toEqual([{ id: 'components', title: 'Components' }]);
    expect(stories.every(item => item.group === 'components')).toBe(true);
  });

  it('follows components as they are added and removed', () => {
    const index = createIndex();
    const badge = write('ui/badge/Badge.vue');

    expect(index.isComponent(badge)).toBe(true);
    expect(
      index.isComponent(path.join(root, 'ui/button/Button.story.vue'))
    ).toBe(false);
    expect(index.isComponent(path.join(root, 'other/Outside.vue'))).toBe(false);

    index.addComponent(badge);
    expect(index.manifest().stories.map(item => item.id)).toContain(
      'auto-badge'
    );

    index.removeComponent(badge);
    expect(index.manifest().stories.map(item => item.id)).not.toContain(
      'auto-badge'
    );
  });
});
