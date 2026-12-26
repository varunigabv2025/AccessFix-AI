'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowUpRight, ArrowRight, Pause, Play, ArrowDown, Menu, X, ScanLine } from 'lucide-react';
import { motion, MotionConfig } from 'framer-motion';
const Scene = dynamic(() => import('./Scene'), {
  ssr: false
});
const Workspace = dynamic(() => import('./Workspace'), {
  ssr: false,
  loading: () => <p role="status">Opening workspace…</p>
});
const flow = ['Scan', 'Analyze', 'Suggest', 'Approve', 'Verify'];
const notes = ['Choose a trusted Next.js directory and the local routes to inspect.', 'Compare JSX source findings with the names exposed by a running browser.', 'See the evidence for a name, or enter the intended action yourself.', 'Read both versions side by side. You decide which label changes to apply.', 'Build the project again and compare browser findings. Failed checks restore the original source.'];
export default function Page() {
  const [mode, setMode] = useState(''),
    [key, setKey] = useState(''),
    [menu, toggle] = useState(false),
    [paused, pause] = useState(true),
    [ok, flip] = useState(false),
    [ready, show] = useState(false),
    [gpu, enable] = useState(false),
    [step, select] = useState(0);
  useEffect(() => {
    const local = location.hash.startsWith('#local=') && location.origin === 'http://127.0.0.1:3000';
    if (local) {
      setKey(location.hash.slice(7));
      history.replaceState(null, '', '/');
      setMode('local');
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    pause(reduced);
    enable(!!document.createElement('canvas').getContext('webgl2') && innerWidth > 620);
  }, []);
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => flip(v => !v), 3600);
    return () => clearInterval(id);
  }, [paused]);
  function launch(target: string) {
    setMode(target);
    toggle(false);
    window.scrollTo(0, 0);
  }
  if (mode) return <Workspace token={mode === 'demo' ? '' : key} setup={mode === 'local' && !key} back={() => launch('')} demo={() => launch('demo')} />;
  return <MotionConfig reducedMotion="user"><a className="skip" href="#main">Skip to content</a>
 <header><a className="brand" href="#main"><i />AccessFix <b>AI</b></a>
 <nav className={menu ? 'open' : ''} onClick={() => toggle(false)}><a href="#product">Product</a><a href="#how">How it works</a><a href="#features">Features</a><a href="#docs">Documentation</a></nav>
 <button className="dark" onClick={() => launch('local')}>Launch App <ArrowUpRight /></button>
 <button className="mobile" aria-expanded={menu} aria-label="Navigation" onClick={() => toggle(!menu)}>{menu ? <X /> : <Menu />}</button></header>
 <main id="main"><section id="product" className="hero">
 <div className="copy"><div className="eyebrow"><span /> Accessibility for Next.js</div>
 <h1>Find barriers.<br /><em>Fix code.</em><br />Build for<br />everyone.</h1>
 <p>Detect accessibility issues, generate meaningful code fixes and verify improvements before shipping.</p>
 <div className="row"><button className="primary" onClick={() => launch('local')}>Scan a Project <ScanLine /></button><button className="outline" onClick={() => launch('demo')}><Play size={15} /> Explore Demo</button></div></div>
 <div className="visual" aria-hidden="true"><div className="halo" /><div className="shadow" />
 {!ready && <div className="fallback"><div>● ● ●　 Toolbar.tsx<pre>{'＜button' + (ok ? ' aria-label="Search"' : '') + '＞\n   ＜SearchIcon /＞\n＜/button＞'}</pre>{ok ? '✓ Button name verified' : '! Missing button name'}</div><b /></div>}
 {gpu && <Scene paused={paused} ok={ok} ready={() => show(true)} />}</div>
 <div className="foot"><a href="#how"><ArrowDown /> Scroll to explore</a><button aria-label={paused ? 'Play animation' : 'Pause animation'} onClick={() => pause(!paused)}>{paused ? <Play /> : <Pause />} Illustrative repair　{ok ? '02' : '01'} / 02</button></div>
 </section>
 <section className="band" id="how"><div className="eyebrow"><span /> How it works</div><h2>From source to sign-off.</h2>
 <div className="steps">{flow.map((v, i) => <button key={v} aria-pressed={i === step} onClick={() => select(i)}>0{i + 1}　{v} <ArrowRight /></button>)}</div>
 <motion.p aria-live="polite" key={step} initial={{
          opacity: .3
        }} animate={{
          opacity: 1
        }}>{notes[step]}</motion.p>
 <button className="primary" onClick={() => launch('demo')}>Try the button repair <ArrowUpRight /></button></section>
 <section className="band" id="features"><div className="eyebrow"><span /> Features</div><h2>Button names, in context.</h2>
 {['Static JSX analysis', 'Runtime checks with axe-core', 'Context-aware suggestions', 'Developer-controlled edits', 'Build and regression checks', 'Local SQLite scan history'].map((v, i) => <div className="feature" key={v}><small>0{i + 1}</small>{v}</div>)}</section>
 <section className="band" id="docs"><div className="eyebrow"><span /> Documentation</div><h2>Accessible software starts with better code.</h2><p>Explore one button in the browser or connect the local companion to scan your own Next.js project. Automated checks cover only part of accessibility.</p><div className="row"><button className="primary" onClick={() => launch('local')}>Launch AccessFix AI <ArrowUpRight /></button><a href="https://github.com/varunigabv2025/AccessFix-AI#readme">Read setup guide ↗</a></div></section></main></MotionConfig>;
}
