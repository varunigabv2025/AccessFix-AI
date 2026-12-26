import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { collect } from '../scanner';
import { audit } from '../runtime-audit';
import { suggest } from '../ai-engine';
import { apply } from '../patch-engine';
import { compare, verify } from '../verification';
if (fs.existsSync('.env')) process.loadEnvFile();
const [directory = 'apps/demo-nextjs', base = 'http://127.0.0.1:3100', ...routes] = process.argv.slice(2);
const root = fs.realpathSync(directory),
  fixture = root === fs.realpathSync('apps/demo-nextjs');
const pages = routes.length ? routes : ['/'];
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base) || pages.some(p => new URL(p, base).origin !== base)) throw Error('Use a loopback origin and relative paths');
const db = new DatabaseSync(process.env.ACCESSFIX_HISTORY || 'history.sqlite');
db.exec('CREATE TABLE IF NOT EXISTS events(project TEXT, at TEXT, action TEXT, total INTEGER, detail TEXT)');
const token = randomBytes(32).toString('hex');
let state: ReturnType<typeof collect> | undefined,
  busy = false,
  hits: string[] | null = null;
const rejected = new Set<string>();
function log(action: string, detail = '') {
  db.prepare('INSERT INTO events VALUES(?,?,?,?,?)').run(root, new Date().toISOString(), action, state?.issues.length ?? 0, detail);
}
function snapshot() {
  const history = db.prepare('SELECT at,action,total,detail FROM events WHERE project=? ORDER BY rowid DESC').all(root);
  return {
    project: path.basename(root),
    pages,
    base,
    history,
    scanned: !!state,
    issues: state?.issues || [],
    hits,
    rejected: [...rejected],
    ai: !!process.env.GEMINI_API_KEY
  };
}
const check = () => verify(root, pages, fixture, 3499);
async function handle({
  action,
  id,
  label,
  approval
}: any) {
  if (action === 'status') return snapshot();
  if (action === 'scan') {
    state = collect(root);
    rejected.clear();
    hits = null;
    log('Scan');
    return snapshot();
  }
  if (!state) throw Error('Run a source scan first');
  if (action === 'audit') {
    hits = fixture ? await check() : await audit(base, pages);
    log('Audit', hits.length + ' runtime failures');
    return snapshot();
  }
  const issue = state.issues.find(x => x.id === id);
  if (!issue || rejected.has(id)) throw Error('Scan again');
  if (action === 'reject') {
    rejected.add(id);
    log('Rejected', id);
    return snapshot();
  }
  if (action === 'suggest' && !issue.label) return suggest(issue);
  if (action !== 'apply' || approval !== true || typeof label !== 'string') throw Error('Approval required');
  try {
    const before = await check();
    const result = (await apply(root, issue, label, state.files.get(issue.file)!, async () => compare(before, await check()))) as ReturnType<typeof compare>;
    state = collect(root);
    hits = result.after;
    rejected.clear();
    log(issue.label === label ? 'Approved' : 'Edited & approved', id + ' · ' + before.length + ' → ' + hits.length + ' runtime failures');
  } catch (e) {
    log('Failed', id);
    throw e;
  }
  return snapshot();
}
const origin = 'http://127.0.0.1:3000';
http.createServer(async (req, res) => {
  if (req.headers.host !== '127.0.0.1:4317' || req.headers.origin !== origin) {
    res.writeHead(403).end();
    return;
  }
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Headers', 'authorization,content-type');
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    res.writeHead(204).end();
    return;
  }
  if (req.method !== 'POST' || req.headers.authorization !== 'Bearer ' + token) {
    res.writeHead(403).end();
    return;
  }
  if (busy) {
    res.writeHead(409).end();
    return;
  }
  busy = true;
  try {
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 4096) throw Error('Request too large');
    }
    res.end(JSON.stringify(await handle(JSON.parse(body))));
  } catch (e) {
    res.writeHead(400).end(JSON.stringify({
      error: String(e)
    }));
  } finally {
    busy = false;
  }
}).listen(4317, '127.0.0.1', () => console.log('Authorized project:', root, '\nOpen ' + origin + '/#local=' + token));

