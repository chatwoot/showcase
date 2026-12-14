import fs from 'node:fs';
import path from 'node:path';

const GLOB_CHARS = /[*?{[]/;
const REGEXP_CHARS = /[.+^$()|[\]\\]/g;

function splitAlternatives(body) {
  const parts = [];
  let depth = 0;
  let current = '';
  [...body].forEach(char => {
    if (char === ',' && depth === 0) {
      parts.push(current);
      current = '';
      return;
    }
    if (char === '{') depth += 1;
    if (char === '}') depth -= 1;
    current += char;
  });
  parts.push(current);
  return parts;
}

function closingBrace(glob, start) {
  let depth = 0;
  for (let index = start; index < glob.length; index += 1) {
    if (glob[index] === '{') depth += 1;
    if (glob[index] === '}') depth -= 1;
    if (depth === 0) return index;
  }
  return -1;
}

function toSource(glob) {
  let source = '';
  let index = 0;
  while (index < glob.length) {
    const char = glob[index];
    if (char === '*' && glob[index + 1] === '*') {
      if (glob[index + 2] === '/') {
        source += '(?:[^/]+/)*';
        index += 3;
      } else {
        source += '.*';
        index += 2;
      }
    } else if (char === '*') {
      source += '[^/]*';
      index += 1;
    } else if (char === '?') {
      source += '[^/]';
      index += 1;
    } else if (char === '{' && closingBrace(glob, index) !== -1) {
      const end = closingBrace(glob, index);
      const alternatives = splitAlternatives(glob.slice(index + 1, end));
      source += `(?:${alternatives.map(toSource).join('|')})`;
      index = end + 1;
    } else {
      source += char.replace(REGEXP_CHARS, '\\$&');
      index += 1;
    }
  }
  return source;
}

export function globToRegExp(glob) {
  return new RegExp(`^${toSource(glob.replace(/^\.\//, ''))}$`);
}

export function createMatcher(patterns, ignore = []) {
  const included = patterns.map(globToRegExp);
  const ignored = ignore.map(globToRegExp);
  return relativePath =>
    included.some(pattern => pattern.test(relativePath)) &&
    !ignored.some(pattern => pattern.test(relativePath));
}

export function staticBase(pattern) {
  const segments = pattern.replace(/^\.\//, '').split('/');
  const fixed = [];
  segments.slice(0, -1).every(segment => {
    if (GLOB_CHARS.test(segment)) return false;
    fixed.push(segment);
    return true;
  });
  return fixed.join('/');
}

function isSkippedDirectory(name) {
  return name === 'node_modules' || name.startsWith('.');
}

function walk(directory, onFile) {
  let entries;
  try {
    entries = fs.readdirSync(directory, { withFileTypes: true });
  } catch {
    return;
  }
  entries.forEach(entry => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!isSkippedDirectory(entry.name)) walk(fullPath, onFile);
    } else if (entry.isFile()) {
      onFile(fullPath);
    }
  });
}

function isInside(base, parent) {
  return parent === '' || base.startsWith(`${parent}/`);
}

export function toPosix(filePath) {
  return filePath.split(path.sep).join('/');
}

export function findFiles(root, patterns, ignore = []) {
  const matches = createMatcher(patterns, ignore);
  const bases = [...new Set(patterns.map(staticBase))];
  const topLevelBases = bases.filter(
    base => !bases.some(other => other !== base && isInside(base, other))
  );
  const files = new Set();
  topLevelBases.forEach(base => {
    walk(path.join(root, base), fullPath => {
      const relativePath = toPosix(path.relative(root, fullPath));
      if (matches(relativePath)) files.add(fullPath);
    });
  });
  return [...files].sort();
}
