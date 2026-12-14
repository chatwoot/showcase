import { titleFromName } from '../shared/slug.js';

const INLINE_OPTIONS = /\[([^\]]*)\]\s*\.includes\(/;
const QUOTED = /(['"`])((?:(?!\1).)*)\1/g;

const TYPE_BY_DECLARED = {
  Boolean: 'boolean',
  Number: 'number',
  String: 'text',
  Array: 'json',
  Object: 'json',
};

const PLACEHOLDER_BY_DECLARED = {
  String: property => property.options?.[0] ?? titleFromName(property.key),
  Number: () => 1,
  Boolean: () => false,
  Array: () => [],
  Object: () => ({}),
  Function: () => () => {},
};

export function optionsFromValidator(validator) {
  const match = INLINE_OPTIONS.exec(String(validator));
  if (!match) return null;
  const options = [...match[1].matchAll(QUOTED)].map(quoted => quoted[2]);
  return options.length ? options : null;
}

function typeFromValue(value) {
  if (typeof value === 'boolean') return 'boolean';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'string') return 'text';
  if (typeof value === 'object' && value !== null) return 'json';
  return null;
}

function typeFromDeclared(types) {
  const known = types.map(type => TYPE_BY_DECLARED[type]).filter(Boolean);
  if (known.length) return known[0];
  return types.length ? null : 'text';
}

function normalizeOverride(override) {
  if (Array.isArray(override)) return { type: 'select', options: override };
  if (typeof override === 'string') return { type: override };
  return override ?? null;
}

function controlFor(key, value, property, override) {
  const forced = normalizeOverride(override);
  if (forced) return { key, ...forced };
  if (typeof value === 'function') return null;
  if (property?.options) {
    return { key, type: 'select', options: property.options };
  }
  const type = typeFromValue(value) ?? typeFromDeclared(property?.types ?? []);
  return type ? { key, type } : null;
}

export function buildControls(state, properties = [], overrides = {}) {
  const byKey = new Map(properties.map(property => [property.key, property]));
  const keys = new Set([...byKey.keys(), ...Object.keys(state)]);
  return [...keys]
    .map(key => {
      const property = byKey.get(key);
      const control = controlFor(key, state[key], property, overrides[key]);
      if (!control) return null;
      return {
        ...control,
        required: Boolean(property?.required),
        declared: property?.types ?? [],
      };
    })
    .filter(Boolean);
}

export function placeholderState(properties) {
  const state = {};
  properties.forEach(property => {
    if (!property.required || property.defaultValue !== undefined) return;
    const type = property.types.find(name => PLACEHOLDER_BY_DECLARED[name]);
    if (type) state[property.key] = PLACEHOLDER_BY_DECLARED[type](property);
  });
  return state;
}
