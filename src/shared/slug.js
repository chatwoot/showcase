const COMBINING_MARKS = /[̀-ͯ]/g;

export function slugify(text) {
  return String(text)
    .normalize('NFKD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function uniqueSlug(text, taken, fallback) {
  const base = slugify(text) || fallback;
  let slug = base;
  let count = 1;
  while (taken.has(slug)) {
    count += 1;
    slug = `${base}-${count}`;
  }
  taken.add(slug);
  return slug;
}

export function titleFromName(name) {
  return String(name)
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, first => first.toUpperCase());
}
