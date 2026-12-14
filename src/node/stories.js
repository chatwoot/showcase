import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import { createMatcher, findFiles, staticBase, toPosix } from './glob.js';
import { parseVueStory } from './parseVueStory.js';
import { titleFromName, uniqueSlug } from '../shared/slug.js';
import { PLAYGROUND_TITLE, variantSlug } from '../shared/variants.js';

const MANIFEST_VERSION = 1;
const AUTO_GROUP = { id: 'showcase-auto', title: 'Without a story' };

const AUTO_ID_PREFIX = 'auto';
const AUTO_VARIANT = { title: PLAYGROUND_TITLE, dynamic: false, source: '' };
const STORY_FOLDERS = ['story', 'stories'];

function componentNameOf(file) {
  return path.basename(file, '.vue').replace(/\.story$/, '');
}

function fallbackTitle(file) {
  return titleFromName(componentNameOf(file));
}

function docsFileFor(file) {
  return file.replace(/\.\w+$/, '.md');
}

function readDocsFile(file) {
  const docsFile = docsFileFor(file);
  return fs.existsSync(docsFile) ? fs.readFileSync(docsFile, 'utf8') : '';
}

function withVariantIds(variants) {
  const taken = new Set();
  return variants.map((variant, index) => ({
    ...variant,
    id: variantSlug(variant.title, index, taken),
  }));
}

function componentPathOfStory(storyFile) {
  const directory = path.dirname(storyFile);
  const isStoryFolder = STORY_FOLDERS.includes(path.basename(directory));
  return path.join(
    isStoryFolder ? path.dirname(directory) : directory,
    componentNameOf(storyFile)
  );
}

function sameName(a, b) {
  const normalize = name => name.toLowerCase().replace(/[^a-z0-9]/g, '');
  return normalize(a) === normalize(b);
}

export function createStoryIndex({
  root,
  stories,
  components = [],
  treeBy = 'title',
  ignore,
  groups,
  compilerSfc,
}) {
  const records = new Map();
  const componentFiles = new Set();
  const matchesStory = createMatcher(stories, ignore);
  const isListedComponent = createMatcher(components, ignore);
  const componentBases = components
    .map(pattern => path.join(root, staticBase(pattern)))
    .sort((a, b) => b.length - a.length);

  const relative = file => toPosix(path.relative(root, file));
  const componentBaseOf = file =>
    componentBases.find(base => file.startsWith(`${base}${path.sep}`));

  function isComponent(file) {
    const relativePath = relative(file);
    return (
      path.extname(file) === '.vue' &&
      isListedComponent(relativePath) &&
      !matchesStory(relativePath)
    );
  }

  function matchingGroup(title, file) {
    return groups.find(group =>
      group.include?.({ title, path: relative(file) })
    );
  }

  function read(file) {
    const parsed = parseVueStory(fs.readFileSync(file, 'utf8'), {
      parse: compilerSfc.parse,
      filename: file,
    });
    const title = parsed.title || fallbackTitle(file);
    const matchedGroup = matchingGroup(title, file);
    return {
      ...parsed,
      file,
      path: relative(file),
      auto: false,
      title,
      group: parsed.group ?? matchedGroup?.id ?? null,
      docs: parsed.docs || readDocsFile(file),
    };
  }

  function autoTitle(file) {
    const base = componentBaseOf(file);
    const segments = toPosix(path.relative(base, file))
      .replace(/\.\w+$/, '')
      .split('/');
    const name = segments.pop();
    const parent = segments[segments.length - 1];
    if (parent && sameName(parent, name)) segments.pop();
    return [...segments, name].join('/');
  }

  function placement(record) {
    const base = componentBaseOf(record.file) ?? root;
    const directories = toPosix(path.relative(base, path.dirname(record.file)))
      .split('/')
      .filter(name => name && !STORY_FOLDERS.includes(name));
    const name = componentNameOf(record.file);
    const isIndex = name.toLowerCase() === 'index' && directories.length > 0;
    const label = isIndex ? directories[directories.length - 1] : name;
    return { folders: directories.map(titleFromName), label };
  }

  function autoRecords() {
    const covered = new Set([...records.keys()].map(componentPathOfStory));
    return [...componentFiles]
      .filter(file => !covered.has(file.replace(/\.\w+$/, '')))
      .map(file => ({
        file,
        path: relative(file),
        auto: true,
        title: autoTitle(file),
        group:
          treeBy === 'folder'
            ? (matchingGroup(autoTitle(file), file)?.id ?? null)
            : AUTO_GROUP.id,
        dynamic: false,
        implicit: false,
        variants: [AUTO_VARIANT],
        docs: '',
      }));
  }

  function byTitle(a, b) {
    return a.title.localeCompare(b.title) || a.path.localeCompare(b.path);
  }

  function list() {
    const taken = new Set();
    const written = [...records.values()].sort(byTitle).map(record => ({
      ...record,
      id: uniqueSlug(record.title, taken, 'story'),
      variants: withVariantIds(record.variants),
    }));
    const generated = autoRecords()
      .sort(byTitle)
      .map(record => ({
        ...record,
        id: uniqueSlug(
          `${AUTO_ID_PREFIX}-${record.title}`,
          taken,
          AUTO_ID_PREFIX
        ),
        variants: withVariantIds(record.variants),
      }));
    return [...written, ...generated];
  }

  return {
    scan() {
      records.clear();
      componentFiles.clear();
      findFiles(root, stories, ignore).forEach(file => {
        records.set(file, read(file));
      });
      findFiles(root, components, ignore)
        .filter(isComponent)
        .forEach(file => componentFiles.add(file));
    },
    isStory(file) {
      return matchesStory(relative(file));
    },
    isComponent,
    storyFileForDocs(docsFile) {
      return [...records.keys()].find(file => docsFileFor(file) === docsFile);
    },
    update(file) {
      records.set(file, read(file));
    },
    remove(file) {
      records.delete(file);
    },
    addComponent(file) {
      componentFiles.add(file);
    },
    removeComponent(file) {
      componentFiles.delete(file);
    },
    list,
    manifest() {
      const listed = list();
      const hasGenerated = listed.some(story => story.group === AUTO_GROUP.id);
      return {
        version: MANIFEST_VERSION,
        groups: [
          ...groups.map(group => ({ id: group.id, title: group.title })),
          ...(hasGenerated ? [AUTO_GROUP] : []),
        ],
        stories: listed.map(story => ({
          id: story.id,
          title: story.title,
          group: story.group,
          file: story.path,
          auto: story.auto,
          dynamic: story.dynamic,
          hasDocs: Boolean(story.docs),
          ...(treeBy === 'folder' ? placement(story) : {}),
          variants: story.variants
            .filter(variant => variant.title !== undefined)
            .map(variant => ({ id: variant.id, title: variant.title })),
        })),
      };
    },
    meta(id) {
      const story = list().find(candidate => candidate.id === id);
      if (!story) return null;
      return {
        id: story.id,
        file: story.path,
        docs: story.docs ? marked.parse(story.docs) : '',
        variants: Object.fromEntries(
          story.variants.map(variant => [variant.id, variant.source])
        ),
      };
    },
  };
}
