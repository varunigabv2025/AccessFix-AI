import { test } from './runner';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { apply } from '../packages/patch-engine';
import { scan } from '../packages/scanner';
import { compare } from '../packages/verification';
test('conflicts, rollback and edited approvals', async () => {
  const root = fs.realpathSync(fs.mkdtempSync('scratch-')),
    file = path.join(root, 'a.tsx'),
    code = 'export default ()=><button aria-label=" "/>';
  try {
    const i = scan('a.tsx', code)[0];
    fs.writeFileSync(file, code + ' ');
    await assert.rejects(apply(root, i, 'Save', code, async () => true), /changed/);
    fs.writeFileSync(file, code);
    await assert.rejects(apply(root, i, 'Save', code, async () => compare(['a'], ['b'])), /Rolled back/);
    assert.equal(fs.readFileSync(file, 'utf8'), code);
    await apply(root, i, 'Save draft', code, async () => compare(['a'], []));
    assert.match(fs.readFileSync(file, 'utf8'), /aria-label="Save draft"/);
  } finally {
    fs.unlinkSync(file);
    fs.rmdirSync(root);
  }
});
