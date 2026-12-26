import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { preview } from './preview';
import { scan } from '../scanner';
import type { Issue } from '../rules';
export async function apply(root: string, i: Issue, label: string, original: string, verify: () => Promise<unknown>) {
  const file = path.resolve(root, i.file);
  const unchanged = (source: string) => fs.realpathSync(file) === file && file.startsWith(root + path.sep) && fs.statSync(file).nlink === 1 && fs.readFileSync(file, 'utf8') === source;
  if (!unchanged(original) || original.slice(i.start, i.end) !== i.code) throw Error('Source changed. Scan again.');
  const next = original.slice(0, i.start) + preview(i, label) + original.slice(i.end);
  const diag = ts.transpileModule(next, {
    fileName: i.file,
    compilerOptions: {
      jsx: ts.JsxEmit.Preserve
    },
    reportDiagnostics: true
  }).diagnostics;
  if (diag?.some(d => d.category === ts.DiagnosticCategory.Error) || scan(i.file, next).some(x => x.start === i.start)) throw Error('Syntax or naming validation failed');
  if (!unchanged(original)) throw Error('Conflict. Scan again.');
  fs.writeFileSync(file, next);
  try {
    const result = await verify();
    if (!unchanged(next)) throw Error('Concurrent edit');
    return result;
  } catch (e) {
    if (!unchanged(next)) throw Error('File changed externally. Automatic restoration stopped. Inspect ' + i.file);
    fs.writeFileSync(file, original);
    throw Error('Rolled back. ' + String(e));
  }
}
