import type { App } from 'vue';

export interface SetupContext {
  app: App;
  story: { id: string };
  variant: { title?: string } | null;
  /** Reactive toolbar values: `theme`, `dir`, `background`, `outline` and any custom ones. */
  globals: Record<string, string>;
}

export type SetupVue3 = (context: SetupContext) => void;

export function defineSetupVue3(setup: SetupVue3): SetupVue3;

/** Adds an entry to the Events tab. */
export function logEvent(name: string, payload?: unknown): void;
