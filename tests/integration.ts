import fs from 'node:fs';
import { collect } from '../packages/scanner';
import { apply } from '../packages/patch-engine';
import { verify, compare } from '../packages/verification';
async function run() {
  fs.mkdirSync('work', {
    recursive: true
  });
  const root = fs.realpathSync(fs.mkdtempSync('work/demo-'));
  for (const name of ['app', 'tsconfig.json']) fs.cpSync('apps/demo-nextjs/' + name, root + '/' + name, {
    recursive: true
  });
  const {
    files,
    issues
  } = collect(root);
  const check = () => verify(root, ['/'], true, 3499);
  const before = await check();
  console.log('Before', before);
  console.log(await apply(root, issues[0], 'Search', files.get(issues[0].file)!, async () => compare(before, await check())));
}
run();
