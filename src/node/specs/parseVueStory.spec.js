import { describe, expect, it } from 'vitest';
import { parse } from 'vue/compiler-sfc';
import { parseVueStory } from '../parseVueStory.js';

const read = code => parseVueStory(code, { parse, filename: 'Test.story.vue' });

describe('parseVueStory', () => {
  it('reads the title, group and variant titles without running the file', () => {
    const story = read(`<script setup>
throw new Error('story files are never executed while reading');
</script>

<template>
  <Story title="Components/Button" group="top" :layout="{ type: 'grid' }">
    <Variant title="Basic">
      <Button label="Save" />
    </Variant>
    <Variant :title="'Quoted'">
      <Button label="Send" />
    </Variant>
  </Story>
</template>`);

    expect(story.title).toBe('Components/Button');
    expect(story.group).toBe('top');
    expect(story.variants.map(variant => variant.title)).toEqual([
      'Basic',
      'Quoted',
    ]);
    expect(story.dynamic).toBe(false);
    expect(story.implicit).toBe(false);
  });

  it('marks repeated and computed variants as known only at runtime', () => {
    const story = read(`<template>
  <Story title="Sizes">
    <Variant v-for="size in SIZES" :key="size" :title="size">
      <Button :size="size" />
    </Variant>
  </Story>
</template>`);

    expect(story.dynamic).toBe(true);
    expect(story.variants[0]).toMatchObject({
      title: undefined,
      dynamic: true,
    });
  });

  it('returns the markup inside a variant, dedented', () => {
    const story = read(`<template>
  <Story title="Card">
    <Variant title="Default">
      <div class="p-4">
        <Card title="a > b" />
      </div>
    </Variant>
  </Story>
</template>`);

    expect(story.variants[0].source).toBe(
      '<div class="p-4">\n  <Card title="a > b" />\n</div>'
    );
  });

  it('uses the default slot as the source when a variant has named slots', () => {
    const story = read(`<template>
  <Story title="Card">
    <Variant title="State">
      <template #default="{ state }"><Card v-bind="state" /></template>
      <template #controls>ignored</template>
    </Variant>
  </Story>
</template>`);

    expect(story.variants[0].source).toBe('<Card v-bind="state" />');
  });

  it('treats a story without variants as one implicit variant', () => {
    const story = read(`<template>
  <Story title="Icons/FileIcon">
    <FileIcon type="pdf" />
  </Story>
</template>`);

    expect(story.implicit).toBe(true);
    expect(story.variants).toEqual([
      { title: 'default', dynamic: false, source: '<FileIcon type="pdf" />' },
    ]);
  });

  it('reads notes from a docs block', () => {
    const story = read(`<template>
  <Story title="Button"><Variant title="A"><Button /></Variant></Story>
</template>

<docs lang="md">
# Button
</docs>`);

    expect(story.docs).toBe('# Button');
  });

  it('leaves everything to the runtime when the template has no Story tag', () => {
    const story = read('<template><div /></template>');
    expect(story).toMatchObject({
      title: undefined,
      dynamic: true,
      variants: [],
    });
  });
});
