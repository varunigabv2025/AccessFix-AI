'use client';

import { useState, useEffect } from 'react';
import { ArrowLeft, Check, AlertTriangle, Search, ScanLine } from 'lucide-react';
import type { Issue } from '../../../packages/rules';
import { preview } from '../../../packages/patch-engine/preview';
const code = '<button>\n  <SearchIcon />\n</button>';
const sample: Issue = {
  id: 'toolbar#1',
  file: 'Toolbar.tsx',
  line: 1,
  code,
  kind: 'confirmed',
  reason: 'The rendered search icon has no name. Its search action is known in this example.',
  label: 'Search',
  start: 0,
  end: code.length,
  offset: 7,
  icon: code.indexOf(' />')
};
type Event = {
  at: string;
  action: string;
  total: number;
  detail: string;
};
type Data = {
  project: string;
  pages: string[];
  base: string;
  history: Event[];
  issues: Issue[];
  hits: string[] | null;
  scanned: boolean;
  rejected: string[];
  ai: boolean;
};
const seed: Data = {
  project: 'Search toolbar',
  pages: ['/'],
  base: 'Browser example',
  history: [],
  issues: [],
  hits: null,
  scanned: false,
  rejected: [],
  ai: false
};
const tabs = ['Overview', 'Projects', 'Accessibility Issues', 'Suggested Fixes', 'Scan History', 'Reports', 'Settings'];
async function browserAudit(label: string) {
  const axe = (await import('axe-core')).default;
  const frame = document.createElement('div');
  frame.title = 'Temporary audit target';
  frame.style.cssText = 'position:fixed;left:-9999px;width:300px;height:150px';
  frame.tabIndex = -1;
  document.body.appendChild(frame);
  try {
    const doc = frame;
    doc.innerHTML = '<button tabindex=-1><svg width="20" height="20"><circle cx="8" cy="8" r="5"/></svg></button>';
    if (label) {
      doc.querySelector('button')!.setAttribute('aria-label', label);
      doc.querySelector('svg')!.setAttribute('aria-hidden', 'true');
    }
    const r = await axe.run(frame, {
      runOnly: ['button-name']
    });
    return r.violations.flatMap((v: any) => v.nodes.map((n: any) => String(n.target))) as string[];
  } finally {
    frame.remove();
  }
}
export default function Workspace({
  token,
  setup,
  back,
  demo
}: {
  token: string;
  setup: boolean;
  back: () => void;
  demo: () => void;
}) {
  const [data, set] = useState(seed),
    [tab, go] = useState(0),
    [busy, wait] = useState(false),
    [msg, say] = useState(''),
    [q, query] = useState(''),
    [kind, filter] = useState(''),
    [selected, pick] = useState<Issue>(),
    [label, edit] = useState(''),
    [reason, note] = useState(''),
    [fixed, save] = useState('');
  const local = !!token;
  function review(i: Issue) {
    pick(i);
    edit(i.label);
    note(i.reason);
    go(3);
  }
  async function run(action: string) {
    wait(true);
    say(action === 'apply' ? 'Verifying approval…' : action === 'status' ? 'Connecting…' : 'Working…');
    try {
      let d: Data;
      if (local) {
        const res = await fetch('http://127.0.0.1:4317', {
          method: 'POST',
          headers: {
            authorization: 'Bearer ' + token,
            'content-type': 'application/json'
          },
          body: JSON.stringify({
            action,
            id: selected?.id,
            label,
            approval: action === 'apply'
          })
        });
        if (!res.ok) throw Error((await res.json().catch(() => null))?.error || 'Reconnect using the terminal link.');
        const value = await res.json();
        if (action === 'suggest') {
          edit(value.label);
          note('Gemini · review required. ' + value.reason);
          say('Review the suggestion.');
          return;
        }
        d = value;
      } else {
        const hits = action === 'reject' ? data.hits! : await browserAudit(action === 'apply' ? label.trim() : fixed);
        if (action === 'apply' && hits.length) throw Error('The sample still fails.');
        if (action === 'apply') save(label.trim());
        const event = {
          at: new Date().toISOString(),
          action: action === 'reject' ? 'Rejected' : action === 'apply' ? label === sample.label ? 'Approved' : 'Edited & approved' : 'Audit',
          total: hits.length,
          detail: action === 'apply' ? '1 → 0 browser failures' : 'Browser sample'
        };
        d = {
          ...seed,
          scanned: true,
          hits,
          issues: hits.length ? [sample] : [],
          history: [event, ...data.history],
          rejected: action === 'reject' ? [sample.id] : []
        };
      }
      set(d);
      pick(undefined);
      query('');
      filter('');
      if (action === 'scan' || action === 'audit') go(2);
      if (action === 'apply' || action === 'reject') go(0);
      say(action === 'apply' ? '✓ Verified. ' + d.history[0].detail : action === 'reject' ? 'Rejected. No source changed.' : action === 'status' ? 'Connected.' : 'Scan complete.');
    } catch (e) {
      say(String(e));
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (!setup) void run(local ? 'status' : 'audit');
  }, [token, setup]);
  const stats = [['Total issues', data.issues.length], ['Confirmed', data.issues.filter(i => i.kind === 'confirmed').length], ['Needs review', data.issues.filter(i => i.kind === 'review').length], ['Approved', data.history.filter(h => /approved/i.test(h.action)).length], ['Rejected', data.history.filter(h => h.action === 'Rejected').length], ['Runtime failures', data.hits?.length ?? '—']];
  const latest = data.history.find(h => /approved|Failed/i.test(h.action));
  let patch = '';
  if (selected) try {
    patch = preview(selected, label);
  } catch {
    patch = '';
  }
  return <main className="desk"><aside><button onClick={back}><ArrowLeft /> AccessFix AI</button>{!setup && tabs.map((v, i) => <button key={v} disabled={busy} aria-current={tab === i ? 'page' : undefined} onClick={() => {
        go(i);
        pick(undefined);
      }}>{v}</button>)}</aside>
 {setup ? <section><div className="eyebrow"><span /> Local workspace</div><h1>Connect a project</h1><p>From the <a href="https://github.com/varunigabv2025/AccessFix-AI">AccessFix repository</a>, use Node 22.13+ and run these commands. Keep the development server running.</p>
 <pre>npm install{'\n'}npx playwright install chromium{'\n'}npm run dev</pre><p>In a second terminal, choose the included fixture or a trusted project. Open the private link printed by the CLI.</p><pre>npm run local{'\n'}{'\n'}# Or supply your directory, running app and routes{'\n'}npm run local -- "../my-app" http://127.0.0.1:3100 / /about</pre><p>Approval runs the selected project’s build code and edits its files. Only connect projects you trust.</p><button className="primary" onClick={demo}>Try browser demo instead</button></section> : <section><div className="eyebrow"><span />{local ? 'Local project' : 'Browser demo · no disk writes'} / {data.project}</div>
 <h1>{tabs[tab]}</h1><div className="row">{local && <button className="primary" disabled={busy} onClick={() => run('scan')}><ScanLine /> Scan source</button>}<button className="dark" disabled={busy || local && !data.scanned} onClick={() => run('audit')}>Run browser audit</button>{!local && <button className="outline" disabled={busy} onClick={() => {
          save('');
          set(seed);
          pick(undefined);
          go(0);
          say('Reset. Run the browser audit again.');
        }}>Reset demo</button>}</div>
 <p role="status">{msg}</p>
 {tab === 0 && <><div className="stats">{stats.map(([k, v]) => <div key={k}>{k}<strong>{data.scanned ? v : '—'}</strong></div>)}</div>
 <p>Build verification · {local ? latest ? latest.action === 'Failed' ? 'Failed' : 'Passed' : 'Not run' : 'Local companion only'}</p>
 <p>Recent issue counts · {data.history.filter(h => ['Audit', 'Scan'].includes(h.action) || /approved/i.test(h.action)).slice(0, 8).reverse().map(h => h.total).join(' → ') || 'No scans yet'}</p></>}
 {(tab === 1 || tab === 6) && <><h2>{data.project}</h2><p>{data.base} · {data.pages.join(', ')}</p><p>Gemini {data.ai ? 'available on request' : 'off'} · Rule-based suggestions enabled</p><p>Change the directory and routes by restarting the CLI. Runtime findings are listed separately from static findings.</p></>}
 {[0, 2, 3].includes(tab) && !selected && data.scanned && <>
 <div className="row"><label><Search size={16} /> <input aria-label="Search issues" placeholder="Search file or code" value={q} onChange={e => query(e.target.value)} /></label><select aria-label="Confidence filter" value={kind} onChange={e => filter(e.target.value)}><option value="">All issues</option><option value="confirmed">Confirmed</option><option value="review">Needs review</option></select></div>
 {!data.issues.length && <p><Check /> No button-name findings in this scan.</p>}
 {data.issues.filter(i => (!kind || kind === i.kind) && (i.id + i.code + i.file + i.reason).toLowerCase().includes(q.toLowerCase())).map(i => <article key={i.id}><small>{i.id} · {i.file} line {i.line}</small><h2><AlertTriangle /> Button name · {i.kind === 'confirmed' ? 'Critical · confirmed' : 'Potential · needs review'}</h2><p>{i.reason}</p><pre>{i.code}</pre><button className="dark" disabled={busy || data.rejected.includes(i.id)} onClick={() => review(i)}>{data.rejected.includes(i.id) ? 'Rejected' : i.label ? 'Review fix' : 'Enter action'}</button></article>)}
 {data.hits?.map(h => <p key={h}>Runtime · button-name · {h}</p>)}</>}
 {selected && <article><small>{selected.file} · line {selected.line} · Unverified patch</small><p>{reason}</p>
 <label>Edit accessible name <input disabled={busy} value={label} placeholder="Describe the action" onChange={e => edit(e.target.value)} /></label>
 {data.ai && !selected.label && <button disabled={busy} onClick={() => run('suggest')}>Suggest via Gemini (sends icon and handler names)</button>}
 <div className="diff"><div>Original<pre>{selected.code}</pre></div><div>Patch preview<pre>{patch || 'Enter a valid plain text action.'}</pre></div></div>
 <div className="row"><button className="primary" disabled={busy || !patch} onClick={() => run('apply')}>{local ? 'Approve, write & build' : 'Approve & verify'}</button><button className="outline" disabled={busy} onClick={() => run('reject')}>Reject fix</button></div></article>}
 {tab === 4 && <>{!data.history.length && <p>No history yet.</p>}{data.history.map((h, i) => <article key={i}>{new Date(h.at).toLocaleString()} · {h.action} · {h.total} issues<p>{h.detail}</p></article>)}</>}
 {tab === 5 && <><p>Button-name checks only. Results do not establish WCAG compliance. Reports include source snippets.</p><a download="accessfix.json" href={'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(data, null, 2))}>Download JSON report</a></>}
 </section>}</main>;
}
