const WORD_START_BONUS = 20;
const SUBSTRING_SCORE = 100;
const SUBSEQUENCE_SCORE = 40;
const MAX_RESULTS = 60;
const PATH_SEPARATOR = ' / ';

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

export function pathSegments(story) {
  if (story.folders) return [...story.folders, story.label];
  return story.title.split('/').map(segment => segment.trim());
}

function mergeRanges(positions) {
  const ranges = [];
  positions.forEach(position => {
    const last = ranges[ranges.length - 1];
    if (last && last[1] === position) last[1] = position + 1;
    else ranges.push([position, position + 1]);
  });
  return ranges;
}

export function matchText(text, query) {
  const haystack = text.toLowerCase();
  const needle = query.trim().toLowerCase();
  if (!needle) return null;

  const start = haystack.indexOf(needle);
  if (start !== -1) {
    const atWordStart = start === 0 || /[\s/_-]/.test(haystack[start - 1]);
    return {
      score:
        SUBSTRING_SCORE + (atWordStart ? WORD_START_BONUS : 0) - start / 100,
      ranges: [[start, start + needle.length]],
    };
  }

  const positions = [];
  let cursor = 0;
  const found = [...needle.replace(/\s+/g, '')].every(char => {
    const position = haystack.indexOf(char, cursor);
    if (position === -1) return false;
    positions.push(position);
    cursor = position + 1;
    return true;
  });
  if (!found) return null;
  const ranges = mergeRanges(positions);
  return { score: SUBSEQUENCE_SCORE - ranges.length, ranges };
}

export function splitByRanges(text, ranges = []) {
  const parts = [];
  let cursor = 0;
  ranges.forEach(([start, end]) => {
    if (start > cursor) {
      parts.push({ text: text.slice(cursor, start), hit: false });
    }
    parts.push({ text: text.slice(start, end), hit: true });
    cursor = end;
  });
  if (cursor < text.length) {
    parts.push({ text: text.slice(cursor), hit: false });
  }
  return parts;
}

function sortNodes(nodes) {
  nodes.sort((a, b) => collator.compare(a.label, b.label));
  nodes.forEach(node => {
    if (node.kind === 'folder') sortNodes(node.children);
  });
  return nodes;
}

function insertStory(nodes, sectionId, story) {
  const segments = pathSegments(story);
  let level = nodes;
  let path = sectionId;
  segments.slice(0, -1).forEach(segment => {
    path = `${path}/${segment}`;
    let folder = level.find(
      node => node.kind === 'folder' && node.label === segment
    );
    if (!folder) {
      folder = { kind: 'folder', key: path, label: segment, children: [] };
      level.push(folder);
    }
    level = folder.children;
  });
  level.push({
    kind: 'story',
    key: story.id,
    label: segments[segments.length - 1],
    story,
  });
}

function withoutRepeatedFolder(section) {
  return section.nodes.flatMap(node => {
    const repeatsTitle =
      node.kind === 'folder' &&
      collator.compare(node.label, section.title) === 0;
    return repeatsTitle ? node.children : [node];
  });
}

function compactFolders(nodes) {
  return nodes.map(node => {
    if (node.kind !== 'folder') return node;
    const children = compactFolders(node.children);
    if (children.length !== 1) return { ...node, children };
    const [onlyChild] = children;
    if (onlyChild.kind === 'story') return onlyChild;
    return {
      ...onlyChild,
      label: `${node.label}${PATH_SEPARATOR}${onlyChild.label}`,
    };
  });
}

export function buildSections(stories, groups) {
  const sections = [
    { id: '', title: '', nodes: [] },
    ...groups.map(group => ({ ...group, nodes: [] })),
  ];
  stories.forEach(story => {
    const section =
      sections.find(candidate => candidate.id === story.group) ?? sections[0];
    insertStory(section.nodes, section.id, story);
  });
  return sections
    .filter(section => section.nodes.length)
    .map(section => ({
      ...section,
      key: `section:${section.id}`,
      nodes: sortNodes(compactFolders(withoutRepeatedFolder(section))),
    }));
}

function countStories(nodes) {
  return nodes.reduce(
    (count, node) =>
      count + (node.kind === 'story' ? 1 : countStories(node.children)),
    0
  );
}

function pathTo(nodes, storyId) {
  let found = null;
  nodes.some(node => {
    if (node.kind === 'story') {
      if (node.story.id === storyId) found = [];
    } else {
      const below = pathTo(node.children, storyId);
      if (below) found = [node.key, ...below];
    }
    return Boolean(found);
  });
  return found;
}

export function ancestorKeys(sections, storyId) {
  let keys = null;
  sections.some(section => {
    const folders = pathTo(section.nodes, storyId);
    if (folders) keys = { section: section.key, folders };
    return Boolean(folders);
  });
  return keys;
}

export function storiesInOrder(sections) {
  const ordered = [];
  const visit = node => {
    if (node.kind === 'story') ordered.push(node.story);
    else node.children.forEach(visit);
  };
  sections.forEach(section => section.nodes.forEach(visit));
  return ordered;
}

export function treeRows(sections, { closed, openSection, active }) {
  const rows = [];
  const visit = (node, depth) => {
    if (node.kind === 'folder') {
      const open = !closed.includes(node.key);
      rows.push({
        kind: 'folder',
        key: node.key,
        depth,
        label: node.label,
        count: countStories(node.children),
        open,
        current: !open && Boolean(pathTo(node.children, active.storyId)),
      });
      if (open) node.children.forEach(child => visit(child, depth + 1));
      return;
    }
    rows.push({
      kind: 'story',
      key: node.key,
      depth,
      label: node.label,
      story: node.story,
      active: node.story.id === active.storyId,
    });
  };
  const hasSeveral = sections.filter(section => section.title).length > 1;

  sections.forEach(section => {
    if (!section.title || !hasSeveral) {
      section.nodes.forEach(node => visit(node, 0));
      return;
    }
    const open = section.key === openSection;
    rows.push({
      kind: 'section',
      key: section.key,
      label: section.title,
      count: countStories(section.nodes),
      open,
      current: !open && Boolean(pathTo(section.nodes, active.storyId)),
    });
    if (open) section.nodes.forEach(node => visit(node, 1));
  });
  return rows;
}

export function searchRows(stories, query) {
  const results = [];
  stories.forEach(story => {
    const label = pathSegments(story).join(PATH_SEPARATOR);
    const titleMatch = matchText(label, query);
    const variantMatches = story.variants
      .map(variant => ({ variant, match: matchText(variant.title, query) }))
      .filter(item => item.match);
    if (!titleMatch && !variantMatches.length) return;
    const bestVariant = Math.max(
      0,
      ...variantMatches.map(item => item.match.score)
    );
    results.push({
      score: Math.max(titleMatch?.score ?? 0, bestVariant - 1),
      rows: [
        {
          kind: 'story',
          key: story.id,
          depth: 0,
          label,
          ranges: titleMatch?.ranges,
          story,
        },
        ...variantMatches.map(({ variant, match }) => ({
          kind: 'variant',
          key: `${story.id}/${variant.id}`,
          depth: 1,
          label: variant.title,
          ranges: match.ranges,
          story,
          variantId: variant.id,
        })),
      ],
    });
  });
  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .flatMap(result => result.rows);
}
