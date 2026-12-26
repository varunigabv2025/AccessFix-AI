import ts from 'typescript';
import { button, type Issue } from '../rules';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const load = createRequire(path.resolve('package.json'));
let morph: any;
try {
  morph = load('ts-morph');
} catch (e: any) {
  if (e.code !== 'MODULE_NOT_FOUND' || process.env.ACCESSFIX_REQUIRE_MORPH === '1' || !String(e.message).startsWith("Cannot find module 'ts-morph'")) throw e;
}
export const scannerBackend = morph ? 'ts-morph' : 'typescript';
export function scan(file: string, source: string) {
  const T: typeof ts = morph?.ts || ts;
  const s: ts.SourceFile = morph ? new morph.Project({
    useInMemoryFileSystem: true,
    skipAddingFilesFromTsConfig: true
  }).createSourceFile(file, source).compilerNode : T.createSourceFile(file, source, T.ScriptTarget.Latest, true, T.ScriptKind.TSX);
  const refs = new Map<string, string[]>(),
    out: Issue[] = [];
  function walk(n: ts.Node, collect: boolean) {
    if (T.isJsxElement(n) || T.isJsxSelfClosingElement(n)) {
      if (collect) {
        const props = (T.isJsxElement(n) ? n.openingElement : n).attributes.properties;
        for (const a of props) if (T.isJsxAttribute(a) && a.name.getText(s) === 'id' && a.initializer && T.isStringLiteral(a.initializer)) {
          const key = a.initializer.text;
          refs.set(key, [...(refs.get(key) || []), T.isJsxElement(n) ? n.children.filter(T.isJsxText).map(k => k.text).join('').trim() : '']);
        }
      } else {
        const found = button(T, s, n, refs);
        if (found) out.push({
          ...found,
          file,
          id: file + '#' + found.start
        });
      }
    }
    T.forEachChild(n, k => walk(k, collect));
  }
  walk(s, true);
  walk(s, false);
  return out;
}
export function collect(root: string) {
  const files = new Map<string, string>();
  function visit(dir: string) {
    for (const item of fs.readdirSync(dir, {
      withFileTypes: true
    })) {
      if (item.name.startsWith('.') || ['node_modules', 'coverage', 'out', 'dist', 'build', 'vendor'].includes(item.name)) continue;
      const f = path.join(dir, item.name);
      if (item.isDirectory()) visit(f);
      if (item.isFile() && /\.[jt]sx$/.test(f)) files.set(path.relative(root, f).replaceAll('\\', '/'), fs.readFileSync(f, 'utf8'));
    }
  }
  visit(root);
  return {
    files,
    issues: [...files].flatMap(([file, source]) => scan(file, source))
  };
}

