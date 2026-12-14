import { camelize, toHandlerKey } from 'vue';
import { optionsFromValidator } from './controls.js';
import { logEvent } from './index.js';

const MODEL_UPDATE = 'update:';

export function componentName(component) {
  const { __name: inferredName, name } = component;
  return inferredName ?? name;
}

export function describeProps(component) {
  const props = component?.props;
  if (!props) return [];
  if (Array.isArray(props)) return props.map(key => ({ key, types: [] }));
  return Object.entries(props).map(([key, definition]) => {
    const isBareType =
      definition === null ||
      typeof definition === 'function' ||
      Array.isArray(definition);
    const descriptor = isBareType ? { type: definition } : definition;
    const types = [descriptor.type]
      .flat()
      .filter(Boolean)
      .map(type => type.name);
    return {
      key,
      types,
      required: Boolean(descriptor.required),
      defaultValue: descriptor.default,
      options: descriptor.validator
        ? optionsFromValidator(descriptor.validator)
        : null,
    };
  });
}

export function defaultsOf(properties) {
  const defaults = {};
  properties.forEach(({ key, types, defaultValue }) => {
    const isFactory =
      typeof defaultValue === 'function' && !types.includes('Function');
    const value = isFactory ? defaultValue() : defaultValue;
    if (value !== undefined) defaults[key] = value;
  });
  return defaults;
}

export function emitListeners(component, state) {
  const emits = component?.emits ?? [];
  const names = Array.isArray(emits) ? emits : Object.keys(emits);
  return Object.fromEntries(
    names.map(name => [
      toHandlerKey(camelize(name)),
      (...values) => {
        if (name.startsWith(MODEL_UPDATE)) {
          state[name.slice(MODEL_UPDATE.length)] = values[0];
        }
        logEvent(name, values.length > 1 ? values : values[0]);
      },
    ])
  );
}

function attributeSource(key, value) {
  const name = key.replace(/\B([A-Z])/g, '-$1').toLowerCase();
  if (typeof value === 'string') return `${name}="${value}"`;
  if (value === true) return name;
  return `:${name}="${JSON.stringify(value).replace(/"/g, "'")}"`;
}

export function componentSource(component, state, defaults) {
  const name = componentName(component) ?? 'Component';
  const attributes = Object.entries(state)
    .filter(([key, value]) => {
      const isRenderable = value !== undefined && typeof value !== 'function';
      return isRenderable && value !== defaults[key];
    })
    .map(([key, value]) => attributeSource(key, value));
  if (!attributes.length) return `<${name} />`;
  if (attributes.length < 3) return `<${name} ${attributes.join(' ')} />`;
  return `<${name}\n  ${attributes.join('\n  ')}\n/>`;
}
