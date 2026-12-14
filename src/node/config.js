import fs from 'node:fs';
import path from 'node:path';
import { loadConfigFromFile } from 'vite';

const CONFIG_FILES = [
  'showcase.config.js',
  'showcase.config.mjs',
  'showcase.config.ts',
  'showcase.config.mts',
];

const SETUP_FILES = ['showcase.setup.js', 'showcase.setup.ts'];

const DEFAULT_STORIES = ['**/*.story.vue'];
const DEFAULT_IGNORE = ['**/dist/**'];
const DEFAULT_PORT = 6180;
const DEFAULT_ACCENT = '#1f93ff';

const DEFAULT_VIEWPORTS = [
  { id: 'mobile', label: 'Mobile', width: 375, height: 667 },
  { id: 'tablet', label: 'Tablet', width: 768, height: 1024 },
  { id: 'laptop', label: 'Laptop', width: 1280, height: 800 },
  { id: 'desktop', label: 'Desktop', width: 1536, height: 864 },
];

const DEFAULT_BACKGROUNDS = [
  { id: 'white', label: 'White', color: '#ffffff' },
  { id: 'light', label: 'Light grey', color: '#f4f4f5' },
  { id: 'dark', label: 'Dark grey', color: '#18181b' },
  { id: 'black', label: 'Black', color: '#000000' },
];

export function defineConfig(config) {
  return config;
}

function findFirst(directory, names) {
  return names
    .map(name => path.join(directory, name))
    .find(candidate => fs.existsSync(candidate));
}

function resolveSetupFile(root, setupFile) {
  if (!setupFile) return findFirst(root, SETUP_FILES) ?? null;
  const resolved = path.resolve(root, setupFile);
  if (!fs.existsSync(resolved)) {
    throw new Error(`[showcase] setupFile not found: ${resolved}`);
  }
  return resolved;
}

function resolveLogo(root, logo) {
  if (!logo) return null;
  const files = typeof logo === 'string' ? { light: logo, dark: logo } : logo;
  return {
    light: path.resolve(root, files.light),
    dark: path.resolve(root, files.dark ?? files.light),
  };
}

function resolveGlobals(globals = []) {
  return globals.map(item => ({
    ...item,
    default: item.default ?? item.options[0],
  }));
}

export function resolveConfig(config, { cwd }) {
  const root = path.resolve(cwd, config.root ?? '.');
  return {
    cwd,
    root,
    stories: config.stories ?? DEFAULT_STORIES,
    components: config.components ?? [],
    treeBy: config.treeBy ?? 'title',
    ignore: config.ignore ?? DEFAULT_IGNORE,
    setupFile: resolveSetupFile(root, config.setupFile),
    outDir: path.resolve(cwd, config.outDir ?? 'dist-showcase'),
    port: config.port ?? DEFAULT_PORT,
    title: config.title ?? 'Showcase',
    logo: resolveLogo(root, config.logo),
    accent: config.accent ?? DEFAULT_ACCENT,
    darkClass: config.darkClass ?? 'dark',
    defaultLayout: config.defaultLayout ?? { type: 'grid', width: 480 },
    groups: config.groups ?? [],
    viewports: config.viewports ?? DEFAULT_VIEWPORTS,
    backgrounds: config.backgrounds ?? DEFAULT_BACKGROUNDS,
    globals: resolveGlobals(config.globals),
    viteConfigFile: config.viteConfigFile,
    ignoreVitePlugins: config.ignoreVitePlugins ?? [],
    vite: config.vite ?? {},
  };
}

export async function loadConfig({ cwd, configFile, command, mode }) {
  const file = configFile
    ? path.resolve(cwd, configFile)
    : findFirst(cwd, CONFIG_FILES);
  if (configFile && !fs.existsSync(file)) {
    throw new Error(`[showcase] config file not found: ${file}`);
  }
  const loaded = file
    ? await loadConfigFromFile({ command, mode }, file, cwd)
    : null;
  return resolveConfig(loaded?.config ?? {}, { cwd });
}
