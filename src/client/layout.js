const BARE_NUMBER = /^\d+(\.\d+)?$/;

function toLength(value) {
  if (value === undefined || value === null || value === '') return undefined;
  return BARE_NUMBER.test(String(value)) ? `${value}px` : String(value);
}

export function resolveMode(requestedMode, layout) {
  if (requestedMode) return requestedMode;
  return layout.type === 'single' ? 'solo' : 'grid';
}

export function resolveSelectedId(ids, requestedId, mode) {
  if (ids.includes(requestedId)) return requestedId;
  return mode === 'solo' ? (ids[0] ?? null) : null;
}

export function cardStyle(layout) {
  const width = toLength(layout.width);
  return {
    width: layout.type === 'single' ? (width ?? '100%') : width,
    minHeight: toLength(layout.height),
  };
}
