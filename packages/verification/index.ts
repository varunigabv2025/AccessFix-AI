import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import path from 'node:path';
import { audit } from '../runtime-audit';
export function compare(before: string[], after: string[]) {
  if (after.some(hit => !before.includes(hit)) || after.length >= before.length) throw Error('No verified reduction or a new failing selector appeared.');
  return {
    before,
    after
  };
}
export async function verify(root: string, pages: string[], fixture: boolean, port: number) {
  const bin = createRequire(path.join(root, 'package.json')).resolve('next/dist/bin/next');
  const env = {
    ...process.env
  };
  delete env.GEMINI_API_KEY;
  try {
    await promisify(execFile)(process.execPath, [bin, 'build', ...(fixture ? ['--webpack'] : [])], {
      cwd: root,
      timeout: 240000,
      env,
      maxBuffer: 8000000
    });
  } catch (e: any) {
    throw Error('Build failed. ' + String(e.stderr || e.message).slice(-700));
  }
  const base = 'http://127.0.0.1:' + port;
  if (fixture) return audit(base, pages, root);
  const child = spawn(process.execPath, [bin, 'start', '-H', '127.0.0.1', '-p', String(port)], {
    cwd: root,
    env,
    stdio: 'inherit'
  });
  try {
    for (let attempt = 0; attempt < 60; attempt++) {
      await new Promise(r => setTimeout(r, 350));
      if (child.exitCode !== null) throw Error('Server exited. Check verification port.');
      try {
        await fetch(base, {
          signal: AbortSignal.timeout(1000)
        });
      } catch {
        continue;
      }
      return await audit(base, pages);
    }
    throw Error('Production server unavailable');
  } finally {
    child.kill();
  }
}
