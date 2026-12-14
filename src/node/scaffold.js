import fs from 'node:fs';
import path from 'node:path';
import { PLAYGROUND_TITLE } from '../shared/variants.js';

const COMPONENT_EXTENSION = '.vue';

function storyContent({ name, title }) {
  return `<script setup>
import ${name} from './${name}.vue';
</script>

<template>
  <Story title="${title}">
    <Variant title="${PLAYGROUND_TITLE}" :component="${name}" />
  </Story>
</template>
`;
}

export function addStory({ cwd = process.cwd(), component, title }) {
  const file = path.resolve(cwd, component);
  if (!fs.existsSync(file)) {
    throw new Error(`[showcase] component not found: ${file}`);
  }
  if (path.extname(file) !== COMPONENT_EXTENSION) {
    throw new Error(
      `[showcase] cannot create a story for ${path.basename(file)}. Use a .vue component.`
    );
  }
  const name = path.basename(file, COMPONENT_EXTENSION);
  const storyFile = path.join(path.dirname(file), `${name}.story.vue`);
  if (fs.existsSync(storyFile)) {
    throw new Error(`[showcase] story already exists: ${storyFile}`);
  }

  fs.writeFileSync(
    storyFile,
    storyContent({ name, title: title ?? `Components/${name}` })
  );
  return storyFile;
}
