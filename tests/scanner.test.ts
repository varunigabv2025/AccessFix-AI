import { test } from './runner';
import assert from 'node:assert/strict';
import { scan, collect, scannerBackend } from '../packages/scanner';
test('fixture and known intents', () => {
  console.log('Active parser',scannerBackend);
  if(process.env.ACCESSFIX_REQUIRE_MORPH==='1')assert.equal(scannerBackend,'ts-morph');
  const {
    issues
  } = collect('apps/demo-nextjs');
  assert.deepEqual(issues.map(x => x.line), [10, 11, 15, 16]);
  assert.equal(issues[0].label, 'Search');
  assert.equal(issues.filter(x => x.kind === 'confirmed').length, 2);
});
test('hand-labelled native and custom cases', () => {
  const groups = {
    confirmed: ['<button/>', '<button aria-label=" "/>', '<button><svg/></button>'],
    review: ['<button {...p}/>', '<button>{x}</button>', '<button aria-labelledby="unknown"/>', '<button><Icon/></button>'],
    pass: ['<Button/>', '<button>Send</button>', '<button aria-label="Help"/>', '<button><span>Close</span></button>', '<button hidden/>']
  };
  let tp = 0,
    fp = 0,
    fn = 0;
  for (const [kind, cases] of Object.entries(groups)) for (const code of cases) {
    const actual = scan('x.tsx', code)[0]?.kind || 'pass';
    if (actual === 'confirmed') kind === 'confirmed' ? tp++ : fp++;else if (kind === 'confirmed') fn++;
    assert.equal(actual, kind);
  }
  console.log({
    precision: tp / (tp + fp),
    recall: tp / (tp + fn),
    fp,
    fn
  });
});

