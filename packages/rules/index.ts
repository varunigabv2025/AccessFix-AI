import type ts from 'typescript';
export type Issue = {
  id: string;
  file: string;
  line: number;
  code: string;
  kind: 'confirmed' | 'review';
  reason: string;
  label: string;
  start: number;
  end: number;
  offset: number;
  remove?: [number, number];
  icon?: number;
};
export function button(T: typeof ts, s: ts.SourceFile, n: ts.JsxElement | ts.JsxSelfClosingElement, refs: Map<string, string[]>): Issue | undefined {
  const el = T.isJsxElement(n) ? n.openingElement : n;
  if (el.tagName.getText(s) !== 'button') return;
  const props = el.attributes.properties;
  const attr = (key: string) => props.find((p): p is ts.JsxAttribute => T.isJsxAttribute(p) && p.name.getText(s) === key);
  const value = (a?: ts.JsxAttribute) => !a ? '' : a.initializer && T.isStringLiteral(a.initializer) ? a.initializer.text.trim() : undefined;
  const aria = attr('aria-label'),
    name = value(aria),
    ref = value(attr('aria-labelledby'));
  if (name || value(attr('title')) || attr('hidden') && !attr('hidden')?.initializer || value(attr('aria-hidden')) === 'true') return;
  const start = n.getStart(s),
    line = s.getLineAndCharacterOfPosition(start).line + 1;
  const issue: Issue = {
    id: s.fileName + '#' + start,
    file: s.fileName,
    line,
    code: n.getText(s),
    kind: 'review',
    reason: 'Resolve expressions, visibility or component output in the browser.',
    label: '',
    start,
    end: n.end,
    offset: el.tagName.end - start
  };
  if (aria) issue.remove = [aria.getStart(s) - start, aria.end - start];
  if (props.some(T.isJsxSpreadAttribute) || [name, ref, value(attr('title')), value(attr('aria-hidden'))].includes(undefined) || attr('hidden') || attr('role') || attr('dangerouslySetInnerHTML')) return issue;
  if (ref) {
    if (ref.split(/\s+/).some(k => refs.get(k)?.length === 1 && refs.get(k)?.[0])) return;
    return {
      ...issue,
      reason: 'Check aria-labelledby targets in the rendered document.'
    };
  }
  const kids = T.isJsxElement(n) ? n.children.filter(k => k.getText(s).trim()) : [];
  if (kids.some(k => T.isJsxText(k) && k.getText(s).trim() || T.isJsxElement(k) && k.openingElement.tagName.getText(s) === 'span' && !k.openingElement.attributes.properties.length && k.children.some(c => T.isJsxText(c) && c.getText(s).trim()))) return;
  if (!kids.length) return {
    ...issue,
    kind: 'confirmed',
    reason: 'No text or accessible name was found. Enter the intended action.'
  };
  const child = kids[0];
  if (kids.length === 1 && T.isJsxSelfClosingElement(child)) {
    const tag = child.tagName.getText(s);
    if (tag === 'SearchIcon' && !child.attributes.properties.length && /^\{(handleSearch|onSearch|search)\}$/.test(attr('onClick')?.initializer?.getText(s) || '')) {
      issue.label = 'Search';
      issue.icon = child.tagName.end - start;
      issue.reason = 'SearchIcon and the search handler agree. Confirm the rendered icon has no name.';
    }
    if (tag === 'svg' && !child.attributes.properties.length) return {
      ...issue,
      kind: 'confirmed',
      reason: 'The empty SVG provides no accessible name.'
    };
  }
  return issue;
}
