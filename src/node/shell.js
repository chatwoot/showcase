import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SHELL_DIRECTORY = fileURLToPath(
  new URL('../../dist/shell/', import.meta.url)
);
export const SHELL_ASSETS = '_shell';

const CONFIG_PLACEHOLDER = /(['"])__SHOWCASE_CONFIG__\1/;

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

export const HTML_TYPE = MIME_TYPES['.html'];
export const JSON_TYPE = MIME_TYPES['.json'];

export function mimeType(file) {
  return (
    MIME_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream'
  );
}

export function serializeForHtml(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function dataUri(file) {
  const encoded = fs.readFileSync(file).toString('base64');
  return `data:${mimeType(file)};base64,${encoded}`;
}

function assertShellBuilt() {
  if (fs.existsSync(path.join(SHELL_DIRECTORY, 'index.html'))) return;
  throw new Error(
    '[showcase] The interface is not built. Run "pnpm build" in the showcase package.'
  );
}

export function shellConfig(config, { live, a11y }) {
  return {
    title: config.title,
    accent: config.accent,
    logo: config.logo
      ? { light: dataUri(config.logo.light), dark: dataUri(config.logo.dark) }
      : null,
    viewports: config.viewports,
    backgrounds: config.backgrounds,
    globals: config.globals,
    live,
    a11y,
  };
}

export function renderShellHtml(payload) {
  assertShellBuilt();
  return fs
    .readFileSync(path.join(SHELL_DIRECTORY, 'index.html'), 'utf8')
    .replace(CONFIG_PLACEHOLDER, () => serializeForHtml(payload))
    .replace(
      /<title>[^<]*<\/title>/,
      () => `<title>${escapeHtml(payload.title)}</title>`
    );
}

export function shellAssetFiles() {
  assertShellBuilt();
  const directory = path.join(SHELL_DIRECTORY, SHELL_ASSETS);
  return fs.readdirSync(directory).map(name => ({
    name,
    file: path.join(directory, name),
  }));
}
