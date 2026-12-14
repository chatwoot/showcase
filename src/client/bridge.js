const SOURCE = 'showcase';
const MAX_DEPTH = 6;

function describeNode(node) {
  if (!(node instanceof Element)) return `[${node.constructor.name}]`;
  const id = node.id ? `#${node.id}` : '';
  return `<${node.tagName.toLowerCase()}${id}>`;
}

function plainCollection(value, depth, seen, convert) {
  if (seen.has(value)) return '[Circular]';
  if (depth >= MAX_DEPTH) return Array.isArray(value) ? '[Array]' : '[Object]';
  seen.add(value);
  const next = item => convert(item, depth + 1, seen);
  const result = Array.isArray(value)
    ? value.map(next)
    : Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, next(item)])
      );
  seen.delete(value);
  return result;
}

export function toPlain(value, depth = 0, seen = new WeakSet()) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : String(value);
  }
  if (typeof value === 'bigint' || typeof value === 'symbol') {
    return String(value);
  }
  if (typeof value === 'function') {
    return `[Function ${value.name || 'anonymous'}]`;
  }
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (value instanceof Node) return describeNode(value);
  if (value instanceof Event) {
    return {
      type: value.type,
      target: value.target instanceof Node ? describeNode(value.target) : null,
    };
  }
  if (value instanceof Map) {
    return plainCollection([...value.entries()], depth, seen, toPlain);
  }
  if (value instanceof Set) {
    return plainCollection([...value.values()], depth, seen, toPlain);
  }
  return plainCollection(value, depth, seen, toPlain);
}

export function createBridge() {
  const embedded = window.parent !== window;
  const { origin } = window.location;

  return {
    embedded,
    listen(onMessage) {
      window.addEventListener('message', event => {
        if (event.origin !== origin || event.data?.source !== SOURCE) return;
        onMessage(event.data);
      });
    },
    post(type, payload = {}) {
      if (!embedded) return;
      window.parent.postMessage({ source: SOURCE, type, ...payload }, origin);
    },
  };
}
