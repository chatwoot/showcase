import path from 'node:path';
import {
  build as viteBuild,
  createServer,
  loadConfigFromFile,
  mergeConfig,
  preview as vitePreview,
} from 'vite';
import { loadConfig } from './config.js';
import { SANDBOX_ENTRY, showcasePlugin } from './plugin.js';

export { defineConfig } from './config.js';

async function flattenPlugins(plugins) {
  const resolved = await Promise.all(plugins);
  const nested = await Promise.all(
    resolved.map(plugin =>
      Array.isArray(plugin) ? flattenPlugins(plugin) : [plugin]
    )
  );
  return nested.flat().filter(Boolean);
}

function isIgnored(plugin, names) {
  return names.some(
    name => plugin.name === name || plugin.name?.startsWith(`${name}:`)
  );
}

async function loadProjectViteConfig(config, env) {
  if (config.viteConfigFile === false) return {};
  const file = config.viteConfigFile
    ? path.resolve(config.cwd, config.viteConfigFile)
    : undefined;
  const loaded = await loadConfigFromFile(env, file, config.cwd);
  return loaded?.config ?? {};
}

async function createViteConfig(config, { command, mode }) {
  const projectConfig = await loadProjectViteConfig(config, {
    command,
    mode,
    isSsrBuild: false,
    isPreview: false,
  });
  const shared = { ...projectConfig };
  delete shared.build;
  delete shared.plugins;
  const projectPlugins = await flattenPlugins(projectConfig.plugins ?? []);
  const keptPlugins = projectPlugins.filter(
    plugin => !isIgnored(plugin, config.ignoreVitePlugins)
  );

  const defaults = {
    base: command === 'build' ? './' : '/',
    appType: 'custom',
    cacheDir: path.join(config.cwd, 'node_modules/.showcase'),
    server: { port: config.port },
    build: {
      outDir: config.outDir,
      emptyOutDir: true,
      rollupOptions: { input: { sandbox: SANDBOX_ENTRY } },
    },
  };

  const merged = mergeConfig(
    mergeConfig({ ...shared, plugins: keptPlugins }, defaults),
    config.vite
  );
  return {
    ...merged,
    configFile: false,
    root: config.root,
    plugins: [...merged.plugins, showcasePlugin(config)],
  };
}

export async function dev({ cwd = process.cwd(), configFile, server } = {}) {
  const mode = 'development';
  const config = await loadConfig({ cwd, configFile, command: 'serve', mode });
  const viteConfig = await createViteConfig(config, { command: 'serve', mode });
  const viteServer = await createServer(
    mergeConfig(viteConfig, { server: server ?? {} })
  );
  await viteServer.listen();
  return viteServer;
}

export async function build({ cwd = process.cwd(), configFile, outDir } = {}) {
  const mode = 'production';
  const config = await loadConfig({ cwd, configFile, command: 'build', mode });
  if (outDir) config.outDir = path.resolve(cwd, outDir);
  const viteConfig = await createViteConfig(config, { command: 'build', mode });
  await viteBuild(viteConfig);
  return config.outDir;
}

export async function preview({
  cwd = process.cwd(),
  configFile,
  outDir,
  server,
} = {}) {
  const mode = 'production';
  const config = await loadConfig({ cwd, configFile, command: 'serve', mode });
  return vitePreview({
    configFile: false,
    root: config.root,
    appType: 'mpa',
    build: { outDir: outDir ? path.resolve(cwd, outDir) : config.outDir },
    preview: { port: config.port, ...server },
  });
}
