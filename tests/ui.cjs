const {
    chromium
  } = require('playwright'),
  axe = require('axe-core'),
  path = require('node:path'),
  fs = require('node:fs');
async function run() {
  fs.mkdirSync('work', {
    recursive: true
  });
  const browser = await chromium.launch({
    args: ['--enable-unsafe-swiftshader']
  });
  try {
    for (const width of [1360, 390]) {
      const page = await browser.newPage({
        viewport: {
          width,
          height: width === 390 ? 844 : 820
        }
      });
      page.on('pageerror', e => console.error(e.message));
      page.on('console', m => {
        if (m.type() === 'error') console.log(m.text().slice(0, 200));
      });
      await page.route('**/*', r => {
        const file = new URL(r.request().url()).pathname;
        return r.fulfill({
          path: path.join('apps/web/out', file === '/' ? 'index.html' : file)
        }).catch(() => r.abort());
      });
      await page.goto('http://127.0.0.1:3000/', {
        waitUntil: 'networkidle'
      });
      await page.addScriptTag({
        content: axe.source
      });
      async function inspect(name) {
        await page.waitForTimeout(1000);
        await page.screenshot({
          path: 'work/' + name + width + '.png'
        });
        const result = await page.evaluate(async () => ({
          overflow: document.body.scrollWidth > innerWidth,
          findings: (await window.axe.run()).violations.map(v => [v.id, v.nodes.slice(0, 4).map(n => n.target)])
        }));
        console.log(name, width, JSON.stringify(result));
        if (result.overflow || result.findings.length) process.exitCode = 1;
      }
      await inspect('home');
      const click = name => page.getByRole('button', {
        name,
        exact: true
      }).click({
        timeout: 12000
      });
      await click('Explore Demo');
      await page.getByText('Scan complete.').waitFor({
        timeout: 12000
      });
      await inspect('demo');
      await click('Review fix');
      await inspect('review');
      await click('Approve & verify');
      await page.getByText(/✓ Verified/).waitFor({
        timeout: 12000
      });
      await click('Reset demo');
      await click('Run browser audit');
      await click('Review fix');
      await click('Reject fix');
      await page.getByText('Rejected. No source changed.').waitFor();
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
run();
