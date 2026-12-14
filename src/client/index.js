export const EVENT_NAME = 'showcase:event';

export function logEvent(name, payload) {
  window.dispatchEvent(
    new CustomEvent(EVENT_NAME, { detail: { name, payload } })
  );
}

export function defineSetupVue3(setup) {
  return setup;
}
