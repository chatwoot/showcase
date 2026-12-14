import { IMPLICIT_VARIANT_TITLE } from '../shared/variants.js';

const ELEMENT = 1;
const ATTRIBUTE = 6;
const DIRECTIVE = 7;
const STRING_LITERAL = /^(['"`])((?:(?!\1|\$\{)[^\\]|\\.)*)\1$/s;

function readProp(node, name) {
  const found = node.props.find(prop => {
    if (prop.type === ATTRIBUTE) return prop.name === name;
    return (
      prop.type === DIRECTIVE &&
      prop.name === 'bind' &&
      prop.arg?.content === name
    );
  });
  if (!found) return { value: undefined, dynamic: false };
  if (found.type === ATTRIBUTE) {
    return { value: found.value?.content ?? '', dynamic: false };
  }
  const literal = STRING_LITERAL.exec(found.exp?.content?.trim() ?? '');
  if (literal) return { value: literal[2], dynamic: false };
  return { value: undefined, dynamic: true };
}

function hasDirective(node, name) {
  return node.props.some(prop => prop.type === DIRECTIVE && prop.name === name);
}

function slotName(node) {
  if (node.type !== ELEMENT || node.tag !== 'template') return null;
  const slot = node.props.find(
    prop => prop.type === DIRECTIVE && prop.name === 'slot'
  );
  return slot ? (slot.arg?.content ?? 'default') : null;
}

function dedent(text) {
  const lines = text.replace(/\t/g, '  ').split('\n');
  const indents = lines
    .slice(1)
    .filter(line => line.trim())
    .map(line => line.match(/^ */)[0].length);
  const indent = indents.length ? Math.min(...indents) : 0;
  return lines
    .map((line, index) => (index === 0 ? line : line.slice(indent)))
    .join('\n')
    .trim();
}

function sourceOf(code, nodes) {
  if (!nodes.length) return '';
  const start = nodes[0].loc.start.offset;
  const end = nodes[nodes.length - 1].loc.end.offset;
  return dedent(code.slice(start, end));
}

function variantSource(code, node) {
  const named = node.children.filter(child => slotName(child));
  if (!named.length) return sourceOf(code, node.children);
  const sourceSlot = named.find(child => slotName(child) === 'source');
  const defaultSlot = named.find(child => slotName(child) === 'default');
  const slot = sourceSlot ?? defaultSlot;
  return slot ? sourceOf(code, slot.children) : '';
}

function collect(node, tag, found = []) {
  if (node.type === ELEMENT && node.tag === tag) {
    found.push(node);
    return found;
  }
  (node.children ?? []).forEach(child => collect(child, tag, found));
  return found;
}

function readVariant(code, node) {
  const title = readProp(node, 'title');
  const repeated = hasDirective(node, 'for');
  return {
    title: title.value,
    dynamic: repeated || title.dynamic,
    source: variantSource(code, node),
  };
}

export function parseVueStory(code, { parse, filename }) {
  const { descriptor } = parse(code, { filename, sourceMap: false });
  const docsBlock = descriptor.customBlocks.find(
    block => block.type === 'docs'
  );
  const story = {
    title: undefined,
    group: undefined,
    dynamic: false,
    implicit: false,
    variants: [],
    docs: docsBlock ? docsBlock.content.trim() : '',
  };

  const ast = descriptor.template?.ast;
  if (!ast) {
    story.dynamic = true;
    return story;
  }

  const [storyNode] = collect(ast, 'Story');
  if (!storyNode) {
    story.dynamic = true;
    return story;
  }

  const title = readProp(storyNode, 'title');
  story.title = title.value;
  story.group = readProp(storyNode, 'group').value;
  story.variants = collect(storyNode, 'Variant').map(node =>
    readVariant(code, node)
  );
  if (!story.variants.length) {
    story.implicit = true;
    story.variants = [
      {
        title: IMPLICIT_VARIANT_TITLE,
        dynamic: false,
        source: sourceOf(code, storyNode.children),
      },
    ];
  }
  story.dynamic =
    title.dynamic || story.variants.some(variant => variant.dynamic);
  return story;
}
