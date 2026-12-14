import type { PreviewServer, UserConfig, ViteDevServer } from 'vite';

export interface StoryLayout {
  type?: 'grid' | 'single';
  width?: number | string;
  height?: number | string;
}

export interface StoryGroup {
  id: string;
  title: string;
  include?: (story: { title: string; path: string }) => boolean;
}

export interface Viewport {
  id: string;
  label: string;
  width: number;
  height: number;
}

export interface Background {
  id: string;
  label: string;
  color: string;
}

export interface ToolbarGlobal {
  id: string;
  label: string;
  options: string[];
  default?: string;
}

export interface ShowcaseConfig {
  /** Folder that story paths and the setup file are relative to. Defaults to the project folder. */
  root?: string;
  /** Story file patterns. Defaults to `**\/*.story.vue`. */
  stories?: string[];
  /** Vue component patterns. Each match without a story gets a generated playground. */
  components?: string[];
  /** How the sidebar is arranged: by each story's `title`, or by the folders the files live in. Defaults to `title`. */
  treeBy?: 'title' | 'folder';
  ignore?: string[];
  /** Runs once in the preview before any story. Defaults to `showcase.setup.{js,ts}`. */
  setupFile?: string;
  outDir?: string;
  port?: number;
  title?: string;
  logo?: string | { light: string; dark?: string };
  accent?: string;
  /** Class set on `<html>` in the preview for the dark theme. Defaults to `dark`. */
  darkClass?: string;
  defaultLayout?: StoryLayout;
  groups?: StoryGroup[];
  viewports?: Viewport[];
  backgrounds?: Background[];
  /** Extra toolbar switches. Their values reach the setup file as `globals`. */
  globals?: ToolbarGlobal[];
  /** Path to the Vite config to reuse, or `false` to start from an empty one. */
  viteConfigFile?: string | false;
  /** Names of plugins in the project's Vite config that the explorer should leave out. */
  ignoreVitePlugins?: string[];
  /** Vite options merged on top of the project's config. */
  vite?: UserConfig;
}

export function defineConfig(config: ShowcaseConfig): ShowcaseConfig;

export interface CommandOptions {
  cwd?: string;
  configFile?: string;
}

export function dev(
  options?: CommandOptions & { server?: UserConfig['server'] }
): Promise<ViteDevServer>;

export function build(
  options?: CommandOptions & { outDir?: string }
): Promise<string>;

export function preview(
  options?: CommandOptions & {
    outDir?: string;
    server?: UserConfig['preview'];
  }
): Promise<PreviewServer>;
