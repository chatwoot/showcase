import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { normalizePath } from 'vite';
import { createStoryIndex } from './stories.js';
import {
  escapeHtml,
  HTML_TYPE,
  JSON_TYPE,
  mimeType,
  renderShellHtml,
  serializeForHtml,
  SHELL_ASSETS,
  SHELL_DIRECTORY,
  shellAssetFiles,
  shellConfig,
} from './shell.js';

const VIRTUAL_PREFIX = '/@showcase/';
export const SANDBOX_ENTRY = `${VIRTUAL_PREFIX}sandbox.js`;
const STYLESHEET = /\.(css|scss|sass|less|styl|stylus|pcss|postcss)$/;

const SOURCE_DIRECTORY = fileURLToPath(new URL('../', import.meta.url));
const DOCS_BLOCK = /\?vue&type=docs\b/;
const IMMUTABLE = 'public, max-age=31536000, immutable';

function withoutQuery(id) {
  return id.split('?')[0];
}

function readRuntimeFile(id) {
  const relativePath = withoutQuery(id).slice(VIRTUAL_PREFIX.length);
  const file = path.join(SOURCE_DIRECTORY, relativePath);
  const isInsidePackage = file.startsWith(SOURCE_DIRECTORY);
  return isInsidePackage && fs.existsSync(file)
    ? fs.readFileSync(file, 'utf8')
    : null;
}

function canResolve(requireFromRoot, id) {
  try {
    requireFromRoot.resolve(id);
    return true;
  } catch {
    return false;
  }
}

function themeBootScript(darkClass) {
  return `(function () {
      var theme = /[?&]theme=(dark|light)/.exec(location.hash);
      if (theme && theme[1] === 'dark') {
        document.documentElement.classList.add(${serializeForHtml(darkClass)});
      }
    })();`;
}

function sandboxHtml({ title, darkClass, head = '', entry }) {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <link rel="icon" href="data:," />
    <script>${themeBootScript(darkClass)}</script>
    ${head}
  </head>
  <body>
    <div id="showcase-root"></div>
    ${entry}
  </body>
</html>
`;
}

function collectCss(bundle, entry) {
  const files = new Set();
  const seen = new Set();
  const visit = chunk => {
    if (!chunk || seen.has(chunk.fileName)) return;
    seen.add(chunk.fileName);
    chunk.viteMetadata?.importedCss.forEach(file => files.add(file));
    chunk.imports.forEach(name => visit(bundle[name]));
  };
  visit(entry);
  return [...files];
}

function send(res, contentType, body, cacheControl = 'no-cache') {
  res.statusCode = 200;
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', cacheControl);
  res.end(body);
}

function sendJson(res, value) {
  send(res, JSON_TYPE, JSON.stringify(value));
}

function sendNotFound(res) {
  res.statusCode = 404;
  res.end('Not found');
}

export function showcasePlugin(config) {
  const requireFromRoot = createRequire(path.join(config.root, 'package.json'));
  const hasAxe = canResolve(requireFromRoot, 'axe-core');
  const index = createStoryIndex({
    root: config.root,
    stories: config.stories,
    components: config.components,
    treeBy: config.treeBy,
    ignore: config.ignore,
    groups: config.groups,
    compilerSfc: requireFromRoot('vue/compiler-sfc'),
  });
  let viteConfig;

  function entryCode() {
    const stories = index.list();
    const sandboxConfig = {
      accent: config.accent,
      darkClass: config.darkClass,
      defaultLayout: config.defaultLayout,
      globals: Object.fromEntries(
        config.globals.map(item => [item.id, item.default])
      ),
    };
    return [
      `import { start } from "${VIRTUAL_PREFIX}client/runtime.js";`,
      config.setupFile
        ? `import * as setup from ${JSON.stringify(normalizePath(config.setupFile))};`
        : 'const setup = {};',
      'start({',
      `  config: ${JSON.stringify(sandboxConfig)},`,
      '  setup,',
      `  loadAxe: ${hasAxe ? "() => import('axe-core')" : 'null'},`,
      '  stories: {',
      ...stories.map(
        story =>
          `    ${JSON.stringify(story.id)}: { implicit: ${story.implicit}, auto: ${story.auto}, load: () => import(${JSON.stringify(normalizePath(story.file))}) },`
      ),
      '  },',
      '});',
      '',
    ].join('\n');
  }

  function shellHtml(live) {
    return renderShellHtml(shellConfig(config, { live, a11y: hasAxe }));
  }

  const core = {
    name: 'showcase',
    enforce: 'pre',
    config() {
      const entries = [...config.stories, ...config.components];
      if (config.setupFile) {
        entries.push(
          normalizePath(path.relative(config.root, config.setupFile))
        );
      }
      return { optimizeDeps: { entries } };
    },
    configResolved(resolved) {
      viteConfig = resolved;
      index.scan();
    },
    resolveId(id, importer) {
      if (id.startsWith(VIRTUAL_PREFIX)) return id;
      const isRuntimeImport =
        importer?.startsWith(VIRTUAL_PREFIX) && id.startsWith('.');
      return isRuntimeImport
        ? path.posix.join(path.posix.dirname(withoutQuery(importer)), id)
        : null;
    },
    load(id) {
      if (withoutQuery(id) === SANDBOX_ENTRY) return entryCode();
      return id.startsWith(VIRTUAL_PREFIX) ? readRuntimeFile(id) : null;
    },
    transform(code, id) {
      return DOCS_BLOCK.test(id)
        ? { code: 'export default {};', map: null }
        : null;
    },
    configureServer(server) {
      const clients = new Set();
      let servedEntry = entryCode();

      const broadcast = type => {
        clients.forEach(client => client.write(`data: ${type}\n\n`));
      };

      const moduleGraph = () =>
        server.environments?.client?.moduleGraph ?? server.moduleGraph;

      const refresh = () => {
        const nextEntry = entryCode();
        if (nextEntry === servedEntry) {
          broadcast('stories');
          return;
        }
        servedEntry = nextEntry;
        const graph = moduleGraph();
        const entryModule = graph.getModuleById(SANDBOX_ENTRY);
        if (entryModule) graph.invalidateModule(entryModule);
        broadcast('reload');
      };

      const rebuildStylesheets = () => {
        const graph = moduleGraph();
        graph.fileToModulesMap.forEach((modules, file) => {
          if (!STYLESHEET.test(file)) return;
          modules.forEach(module => graph.invalidateModule(module));
        });
      };

      const reread = file => {
        try {
          index.update(file);
        } catch (error) {
          server.config.logger.warn(`[showcase] ${error.message}`);
          return;
        }
        refresh();
      };

      const onWrite = file => {
        const storyFile = index.isStory(file)
          ? file
          : index.storyFileForDocs(file);
        if (storyFile) reread(storyFile);
      };

      const onAdd = file => {
        if (index.isComponent(file) || index.isStory(file)) {
          rebuildStylesheets();
        }
        if (!index.isComponent(file)) {
          onWrite(file);
          return;
        }
        index.addComponent(file);
        refresh();
      };

      const onRemove = file => {
        if (index.isStory(file)) {
          index.remove(file);
          refresh();
          return;
        }
        if (index.isComponent(file)) {
          index.removeComponent(file);
          refresh();
          return;
        }
        const storyFile = index.storyFileForDocs(file);
        if (storyFile) reread(storyFile);
      };

      server.watcher.on('add', onAdd);
      server.watcher.on('change', onWrite);
      server.watcher.on('unlink', onRemove);

      server.middlewares.use((req, res, next) => {
        const { pathname } = new URL(req.url, 'http://localhost');

        if (pathname === '/' || pathname === '/index.html') {
          send(res, HTML_TYPE, shellHtml(true));
          return;
        }
        if (pathname === '/sandbox.html') {
          const html = sandboxHtml({
            title: config.title,
            darkClass: config.darkClass,
            entry: `<script type="module" src="${SANDBOX_ENTRY}"></script>`,
          });
          server
            .transformIndexHtml(pathname, html)
            .then(transformed => send(res, HTML_TYPE, transformed))
            .catch(next);
          return;
        }
        if (pathname === '/stories.json') {
          sendJson(res, index.manifest());
          return;
        }
        if (pathname.startsWith('/meta/')) {
          const id = path.basename(decodeURIComponent(pathname), '.json');
          const meta = index.meta(id);
          if (meta) sendJson(res, meta);
          else sendNotFound(res);
          return;
        }
        if (pathname === '/_events') {
          res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive',
          });
          res.write('retry: 1000\n\n');
          clients.add(res);
          req.on('close', () => clients.delete(res));
          return;
        }
        if (pathname.startsWith(`/${SHELL_ASSETS}/`)) {
          const file = path.join(
            SHELL_DIRECTORY,
            SHELL_ASSETS,
            path.basename(pathname)
          );
          if (fs.existsSync(file)) {
            send(res, mimeType(file), fs.readFileSync(file), IMMUTABLE);
          } else {
            sendNotFound(res);
          }
          return;
        }
        next();
      });
    },
  };

  const output = {
    name: 'showcase:output',
    enforce: 'post',
    apply: 'build',
    generateBundle(_, bundle) {
      const entry = Object.values(bundle).find(
        chunk =>
          chunk.type === 'chunk' &&
          chunk.isEntry &&
          chunk.facadeModuleId === SANDBOX_ENTRY
      );
      const base = viteConfig.base || './';
      const styles = collectCss(bundle, entry).map(
        file => `<link rel="stylesheet" crossorigin href="${base}${file}" />`
      );
      const preloads = entry.imports.map(
        file => `<link rel="modulepreload" crossorigin href="${base}${file}" />`
      );
      const emit = (fileName, source) => {
        this.emitFile({ type: 'asset', fileName, source });
      };

      emit(
        'sandbox.html',
        sandboxHtml({
          title: config.title,
          darkClass: config.darkClass,
          head: [...preloads, ...styles].join('\n    '),
          entry: `<script type="module" crossorigin src="${base}${entry.fileName}"></script>`,
        })
      );
      emit('index.html', shellHtml(false));
      shellAssetFiles().forEach(({ name, file }) => {
        emit(`${SHELL_ASSETS}/${name}`, fs.readFileSync(file));
      });

      const manifest = index.manifest();
      emit('stories.json', JSON.stringify(manifest));
      manifest.stories.forEach(story => {
        emit(`meta/${story.id}.json`, JSON.stringify(index.meta(story.id)));
      });
    },
  };

  return [core, output];
}
