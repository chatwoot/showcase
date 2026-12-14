const NAME = /^[^\s=/>]+/;

function readTag(source, start, tokens) {
  let index = start;
  const opener = source.startsWith('</', index) ? '</' : '<';
  tokens.push({ type: 'punctuation', text: opener });
  index += opener.length;
  const tagName = NAME.exec(source.slice(index))?.[0] ?? '';
  tokens.push({ type: 'tag', text: tagName });
  index += tagName.length;

  while (index < source.length) {
    const rest = source.slice(index);
    const space = /^\s+/.exec(rest)?.[0];
    const close = /^\/?>/.exec(rest)?.[0];
    const attribute = NAME.exec(rest)?.[0];
    const quote = rest[0] === '"' || rest[0] === "'" ? rest[0] : null;
    if (space) {
      tokens.push({ type: 'text', text: space });
      index += space.length;
    } else if (close) {
      tokens.push({ type: 'punctuation', text: close });
      return index + close.length;
    } else if (rest[0] === '=') {
      tokens.push({ type: 'punctuation', text: '=' });
      index += 1;
    } else if (quote) {
      const end = rest.indexOf(quote, 1);
      const value = end === -1 ? rest : rest.slice(0, end + 1);
      tokens.push({ type: 'value', text: value });
      index += value.length;
    } else if (attribute) {
      tokens.push({ type: 'attribute', text: attribute });
      index += attribute.length;
    } else {
      tokens.push({ type: 'text', text: rest[0] });
      index += 1;
    }
  }
  return index;
}

export function highlightMarkup(source) {
  const tokens = [];
  let index = 0;
  while (index < source.length) {
    const rest = source.slice(index);
    if (rest.startsWith('<!--')) {
      const end = rest.indexOf('-->');
      const comment = end === -1 ? rest : rest.slice(0, end + 3);
      tokens.push({ type: 'comment', text: comment });
      index += comment.length;
    } else if (/^<\/?[A-Za-z]/.test(rest)) {
      index = readTag(source, index, tokens);
    } else if (rest.startsWith('{{')) {
      const end = rest.indexOf('}}');
      const expression = end === -1 ? rest : rest.slice(0, end + 2);
      tokens.push({ type: 'value', text: expression });
      index += expression.length;
    } else {
      const next = rest.slice(1).search(/<\/?[A-Za-z]|<!--|\{\{/);
      const text = next === -1 ? rest : rest.slice(0, next + 1);
      tokens.push({ type: 'text', text });
      index += text.length;
    }
  }
  return tokens;
}
