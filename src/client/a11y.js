const HIGHLIGHT_ATTRIBUTE = 'data-showcase-highlight';
const SHOWCASE_CHROME = { fromShadowDom: ['showcase-variant', '.chrome'] };

export async function runA11y(loadAxe, element) {
  const loaded = await loadAxe();
  const axe = loaded.default ?? loaded;
  const results = await axe.run(
    { include: element, exclude: SHOWCASE_CHROME },
    { resultTypes: ['violations'] }
  );
  return {
    passes: results.passes.length,
    violations: results.violations.map(violation => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      helpUrl: violation.helpUrl,
      nodes: violation.nodes.map(node => ({
        selector: node.target.join(' '),
        summary: node.failureSummary,
      })),
    })),
  };
}

export function highlight(selector) {
  document
    .querySelectorAll(`[${HIGHLIGHT_ATTRIBUTE}]`)
    .forEach(element => element.removeAttribute(HIGHLIGHT_ATTRIBUTE));
  if (!selector) return;
  const element = document.querySelector(selector);
  if (!element) return;
  element.setAttribute(HIGHLIGHT_ATTRIBUTE, '');
  element.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
