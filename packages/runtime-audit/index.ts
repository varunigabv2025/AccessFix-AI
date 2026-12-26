import { chromium } from 'playwright';
import path from 'node:path';
import axe from 'axe-core';
export async function audit(base: string, pages: string[], builtRoot?: string) {
  const browser = await chromium.launch();
  try {
    const hits: string[] = [];
    for (const route of pages) {
      const url = new URL(route, base);
      if (url.origin !== base) throw Error('Only configured local paths are allowed');
      const page = await browser.newPage();
      if (builtRoot) await page.route('**/*', async request => {
        const u = new URL(request.request().url());
        const file = u.pathname === '/' ? 'server/app/index.html' : u.pathname.replace(/^\/_next\//, '');
        if (u.origin !== base || !file.startsWith('static/') && file !== 'server/app/index.html') return request.abort();
        await request.fulfill({
          path: path.join(builtRoot, '.next', file)
        });
      });
      const res = await page.goto(url.href, {
        waitUntil: 'networkidle',
        timeout: 25000
      });
      if (!res?.ok() || new URL(page.url()).origin !== base) throw Error('Page unavailable ' + route);
      await page.addScriptTag({
        content: axe.source
      });
      const results = await page.evaluate(async () => await (window as any).axe.run({
        runOnly: ['button-name']
      }));
      for (const v of results.violations) for (const node of v.nodes) hits.push(route + ' ' + node.target.join(' '));
      await page.close();
    }
    return hits;
  } finally {
    await browser.close();
  }
}
