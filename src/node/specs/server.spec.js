import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { resolveConfig } from '../config.js';
import { build, dev } from '../index.js';
import { showcasePlugin } from '../plugin.js';
import { addStory } from '../scaffold.js';

const EXAMPLE = fileURLToPath(
  new URL('../../../examples/vue/', import.meta.url)
);
const TEMP_STORY = path.join(EXAMPLE, 'src/TempLive.story.vue');
const TEMP_STYLED_STORY = path.join(EXAMPLE, 'src/TempStyled.story.vue');
const WATCHER_SETTLE_TIME = 600;

const wait = ms =>
  new Promise(resolve => {
    setTimeout(resolve, ms);
  });

describe('dev server', () => {
  let server;
  let origin;

  const get = async pathname => {
    const response = await fetch(new URL(pathname, origin));
    return { status: response.status, body: await response.text() };
  };

  const nextLiveEvent = async reader => {
    const { value } = await reader.read();
    const text = new TextDecoder().decode(value);
    return text.includes('data:') ? text : nextLiveEvent(reader);
  };

  beforeAll(async () => {
    server = await dev({ cwd: EXAMPLE, server: { port: 0 } });
    [origin] = server.resolvedUrls.local;
  });

  afterAll(async () => {
    fs.rmSync(TEMP_STORY, { force: true });
    fs.rmSync(TEMP_STYLED_STORY, { force: true });
    await server.close();
  });

  it('serves the interface with the project config filled in', async () => {
    const { status, body } = await get('/');
    expect(status).toBe(200);
    expect(body).toContain('"title":"Showcase example"');
    expect(body).toContain('"live":true');
    expect(body).not.toContain('__SHOWCASE_CONFIG__');
  });

  it('lists every story without running one', async () => {
    const manifest = JSON.parse((await get('/stories.json')).body);
    expect(manifest.version).toBe(1);
    expect(manifest.stories.map(story => story.id)).toEqual([
      'components-button',
      'components-forms-text-field',
      'welcome',
    ]);
  });

  it('serves a sandbox page that loads stories on demand', async () => {
    const page = (await get('/sandbox.html')).body;
    expect(page).toContain('/@vite/client');
    expect(page).toContain('src="/@showcase/sandbox.js"');

    const entry = (await get('/@showcase/sandbox.js')).body;
    expect(entry).toContain('showcase.setup.js');
    expect(entry).toMatch(
      /"welcome": \{ implicit: true, auto: false, load: \(\) => import\(/
    );
  });

  it('serves its runtime from a virtual path and nothing outside the package', async () => {
    const entry = (await get('/@showcase/sandbox.js')).body;
    expect(entry).toContain('"/@showcase/client/runtime.js"');
    expect(entry).not.toContain('node_modules/@chatwoot/showcase');

    const story = await get('/@showcase/client/components/Story.js');
    expect(story.status).toBe(200);
    expect(story.body).toContain('"/@showcase/shared/variants.js"');
  });

  it('refuses to read files outside the package through the virtual path', () => {
    const [plugin] = showcasePlugin(resolveConfig({}, { cwd: EXAMPLE }));
    expect(plugin.load('/@showcase/client/store.js')).toContain('createStore');
    expect(plugin.load('/@showcase/../package.json')).toBeNull();
    expect(plugin.load('/@showcase/../../../../etc/hosts')).toBeNull();
  });

  it('serves sources and notes for one story', async () => {
    const meta = JSON.parse((await get('/meta/components-button.json')).body);
    expect(meta.docs).toContain('<h1>Button</h1>');
    expect(meta.variants.variants).toContain('<BaseButton');
    expect((await get('/meta/unknown.json')).status).toBe(404);
  });

  it('announces added, edited and removed stories', async () => {
    const response = await fetch(new URL('/_events', origin));
    const reader = response.body.getReader();
    await wait(WATCHER_SETTLE_TIME);

    const story = title =>
      `<template><Story title="${title}"><Variant title="One"><p>one</p></Variant></Story></template>`;

    fs.writeFileSync(TEMP_STORY, story('Temp/Live'));
    expect(await nextLiveEvent(reader)).toContain('data: reload');
    let manifest = JSON.parse((await get('/stories.json')).body);
    expect(manifest.stories.map(item => item.id)).toContain('temp-live');
    expect((await get('/@showcase/sandbox.js')).body).toContain('"temp-live"');

    fs.writeFileSync(
      TEMP_STORY,
      story('Temp/Live').replace(
        '</Variant>',
        '</Variant><Variant title="Two"><p>two</p></Variant>'
      )
    );
    expect(await nextLiveEvent(reader)).toContain('data: stories');
    manifest = JSON.parse((await get('/stories.json')).body);
    expect(
      manifest.stories.find(item => item.id === 'temp-live').variants
    ).toHaveLength(2);

    fs.rmSync(TEMP_STORY);
    expect(await nextLiveEvent(reader)).toContain('data: reload');
    manifest = JSON.parse((await get('/stories.json')).body);
    expect(manifest.stories.map(item => item.id)).not.toContain('temp-live');

    await reader.cancel();
  });

  it('rebuilds stylesheets when a story is added, so its new classes get styles', async () => {
    await get('/src/styles.css?import');
    const graph =
      server.environments?.client?.moduleGraph ?? server.moduleGraph;
    const stylesheets = [...graph.idToModuleMap.values()].filter(module =>
      module.file?.endsWith('/src/styles.css')
    );
    expect(stylesheets.some(module => module.transformResult)).toBe(true);

    fs.writeFileSync(
      TEMP_STYLED_STORY,
      '<template><Story title="Temp/Styled"><p class="p-[19px]" /></Story></template>'
    );
    await wait(WATCHER_SETTLE_TIME);

    expect(stylesheets.every(module => !module.transformResult)).toBe(true);
  });
});

describe('build', () => {
  let outDir;

  beforeAll(async () => {
    outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'showcase-build-'));
    await build({ cwd: EXAMPLE, outDir });
  });

  afterAll(() => {
    fs.rmSync(outDir, { recursive: true, force: true });
  });

  const read = file => fs.readFileSync(path.join(outDir, file), 'utf8');

  it('writes a static site that works from any folder', () => {
    const sandbox = read('sandbox.html');
    const [, entry] =
      /<script type="module" crossorigin src="\.\/(assets\/[^"]+)">/.exec(
        sandbox
      );
    expect(fs.existsSync(path.join(outDir, entry))).toBe(true);
    expect(sandbox).toMatch(
      /<link rel="stylesheet" crossorigin href="\.\/assets\/[^"]+\.css"/
    );

    const shell = read('index.html');
    expect(shell).toContain('"live":false');
    expect(shell).toMatch(/src="\.\/_shell\/[^"]+\.js"/);
    const [, shellScript] = /src="\.\/(_shell\/[^"]+\.js)"/.exec(shell);
    expect(fs.existsSync(path.join(outDir, shellScript))).toBe(true);
  });

  it('writes the story list and per-story details as JSON', () => {
    const manifest = JSON.parse(read('stories.json'));
    expect(manifest.stories).toHaveLength(3);
    manifest.stories.forEach(story => {
      expect(JSON.parse(read(`meta/${story.id}.json`)).id).toBe(story.id);
    });
  });

  it('splits each story into its own file', () => {
    const assets = fs.readdirSync(path.join(outDir, 'assets'));
    expect(assets.some(name => /^BaseButton\.story-.+\.js$/.test(name))).toBe(
      true
    );
    expect(assets.some(name => /^TextField\.story-.+\.js$/.test(name))).toBe(
      true
    );
  });
});

describe('addStory', () => {
  let directory;

  beforeAll(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'showcase-add-'));
    fs.writeFileSync(
      path.join(directory, 'Avatar.vue'),
      '<template><img /></template>'
    );
    fs.writeFileSync(
      path.join(directory, 'Badge.vue'),
      '<template><span /></template>'
    );
  });

  afterAll(() => {
    fs.rmSync(directory, { recursive: true, force: true });
  });

  it('creates a story with a playground next to the component', () => {
    const file = addStory({ cwd: directory, component: 'Avatar.vue' });
    const content = fs.readFileSync(file, 'utf8');

    expect(path.basename(file)).toBe('Avatar.story.vue');
    expect(content).toContain("import Avatar from './Avatar.vue';");
    expect(content).toContain('<Story title="Components/Avatar">');
    expect(content).toContain(
      '<Variant title="Playground" :component="Avatar" />'
    );
  });

  it('uses the title it is given', () => {
    const file = addStory({
      cwd: directory,
      component: 'Badge.vue',
      title: 'UI/Badge',
    });

    expect(fs.readFileSync(file, 'utf8')).toContain('<Story title="UI/Badge">');
  });

  it('refuses to overwrite a story', () => {
    expect(() => addStory({ cwd: directory, component: 'Avatar.vue' })).toThrow(
      'story already exists'
    );
  });
});

describe('resolveConfig', () => {
  it('gives a toolbar switch without a default its first option', () => {
    const config = resolveConfig(
      { globals: [{ id: 'locale', label: 'Locale', options: ['en', 'ar'] }] },
      { cwd: EXAMPLE }
    );

    expect(config.globals[0].default).toBe('en');
  });
});
