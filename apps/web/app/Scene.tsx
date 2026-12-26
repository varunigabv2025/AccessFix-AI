'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
type Point = [number, number, number];
const orange = '#ff8515',
  black = '#222124';
function Block({
  size,
  pos,
  color,
  r = .065,
  metal = .24
}: {
  size: Point;
  pos: Point;
  color: string;
  r?: number;
  metal?: number;
}) {
  const geo = useMemo(() => new RoundedBoxGeometry(...size, 3, r), [...size, r]);
  return <mesh geometry={geo} position={pos}><meshStandardMaterial color={color} metalness={metal} roughness={.36} /></mesh>;
}
function Texture({
  symbol,
  ok = false,
  w,
  h,
  pos
}: {
  symbol: string;
  ok?: boolean;
  w: number;
  h: number;
  pos: Point;
}) {
  const map = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = symbol ? 256 : 1024;
    c.height = symbol ? 256 : 608;
    const x = c.getContext('2d')!;
    if (symbol) {
      x.fillStyle = symbol === '✓' || symbol === '!' ? '#fff' : '#222';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.font = 'bold ' + (symbol.length > 1 ? 102 : 168) + 'px Arial';
      if (symbol === 'person') {
        x.lineWidth = 19;
        x.lineCap = 'round';
        x.strokeStyle = '#222';
        x.beginPath();
        x.arc(128, 52, 21, 0, 7);
        x.fill();
        x.stroke(new Path2D('M46 85 Q128 109 210 85 M128 98 V145 L85 211 M128 145 L171 211'));
      } else x.fillText(symbol, 128, 136);
    } else {
      const g = x.createLinearGradient(0, 0, 1024, 608);
      g.addColorStop(0, '#363639');
      g.addColorStop(1, '#101113');
      x.fillStyle = g;
      x.fillRect(0, 0, 1024, 608);
      const text = (s: string, a: number, b: number, color = '#fff', size = 34) => {
        x.fillStyle = color;
        x.font = 'bold ' + size + 'px monospace';
        x.fillText(s, a, b);
      };
      ['#ff8c24', '#afaead', '#777'].forEach((color, i) => {
        x.fillStyle = color;
        x.beginPath();
        x.arc(46 + i * 32, 45, 9, 0, 7);
        x.fill();
      });
      text('Toolbar.tsx', 408, 54, '#ddd', 26);
      x.fillStyle = '#ffffff20';
      x.fillRect(0, 88, 1024, 2);
      ['function Toolbar() {', '  return (', ok ? '    <button aria-label="Search">' : '    <button>', ok ? '      <SearchIcon aria-hidden />' : '      <SearchIcon />', '    </button>', '  )', '}'].forEach((s, i) => {
        text(String(i + 1), 42, 158 + i * 49, '#939397', 26);
        text(s, 105, 158 + i * 49, i === 2 ? ok ? '#8aeab0' : '#ff9844' : i === 3 ? '#ffcc91' : '#eee', 36);
      });
      x.fillStyle = ok ? '#194431' : '#573821';
      x.fillRect(24, 500, 976, 82);
      text(ok ? '✓   Button name verified' : '!   Missing button name', 53, 553, ok ? '#98edbc' : '#ffae65', 32);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [ok, symbol]);
  useEffect(() => () => map.dispose(), [map]);
  return <mesh position={pos}><planeGeometry args={[w, h]} /><meshBasicMaterial transparent map={map} toneMapped={false} /></mesh>;
}
function Tile({
  p,
  s,
  a,
  color,
  scale = 1
}: {
  p: Point;
  s: string;
  a: number;
  color: string;
  scale?: number;
}) {
  return <group position={p} rotation={[.05, a, a]} scale={scale}><Block size={[.95, .95, .27]} color={color} pos={[0, 0, 0]} r={.13} /><Texture pos={[0, 0, .138]} symbol={s} w={.87} h={.87} /></group>;
}
function Rig({
  ok,
  paused
}: {
  ok: boolean;
  paused: boolean;
}) {
  const {
    camera,
    size
  } = useThree();
  useEffect(() => {
    camera.zoom = size.width / 9.6;
    camera.updateProjectionMatrix();
  }, [camera, size]);
  const rig = useRef<THREE.Group>(null);
  useFrame(({
    clock,
    pointer
  }) => {
    if (paused) return;
    const r = rig.current!;
    r.rotation.y += (pointer.x * .14 - r.rotation.y) * .05;
    r.rotation.x += (-pointer.y * .1 - r.rotation.x) * .05;
    r.position.y = Math.sin(clock.elapsedTime * 1.2) * .075;
  });
  const wire = useMemo(() => new THREE.CatmullRomCurve3([[2.48, -.99, .2], [3.28, -1.12, .25], [3.63, -1.81, .42], [3.05, -2.31, .8], [2.15, -2.25, 1]].map(v => new THREE.Vector3(...v))), []);
  return <group ref={rig}>
 <group rotation={[.37, -.42, -.14]} position={[0, -.84, 0]}>
 <Block size={[5.1, .2, 3.06]} pos={[0, 0, .3]} color={orange} r={.1} />
 <Block size={[5.02, .09, 3]} pos={[0, -.096, .3]} color={black} />
 <Block size={[4.61, .04, 1.63]} pos={[0, .11, -.22]} color="#ac5207" />
 {Array.from({
        length: 5
      }, (_, row) => Array.from({
        length: 14
      }, (_, col) => row === 4 && col >= 4 && col < 10 ? null : <Block key={row + '-' + col} size={[row === 4 && col === 3 ? 2.2 : .288, .085, .265]} pos={[row === 4 && col === 3 ? -.16 : (col - 6.5) * .319, .169, row * .309 - .84]} color="#252529" r={.035} />))}
 <Block size={[1.68, .013, .83]} pos={[0, .106, 1.175]} color="#ce660d" />
 <Block size={[1.63, .015, .79]} pos={[0, .114, 1.175]} color="#ffa337" />
 <group position={[0, .03, -1.14]} rotation={[-.22, 0, 0]}>
 <Block size={[5.11, 3.21, .2]} pos={[0, 1.6, 0]} color={orange} r={.1} />
 <Block size={[5.03, 3.14, .14]} pos={[0, 1.6, .061]} color="#111113" />
 <Texture symbol="" ok={ok} w={4.76} h={2.82} pos={[0, 1.61, .134]} />
 <Block size={[.084, .045, .02]} pos={[0, 3.092, .135]} color="#777" />
 </group></group>
 <Tile p={[-2.94, 1.48, .1]} s="person" a={.28} color="#faf9f5" scale={1.15} />
 <Tile p={[3.34, 1.79, 2]} s="✓" a={-.28} color={orange} scale={1.06} />
 <Tile p={[-3.46, -.68, 2.6]} s="&lt;/&gt;" a={-.2} color="#fff" scale={.85} />
 <Tile p={[-.22, 2.97, .4]} s="✦" a={.23} color="#fafafa" scale={.77} />
 <Tile p={[-1.9, -2.18, 1.1]} s="!" a={.29} color={black} scale={.64} />
 <mesh><tubeGeometry args={[wire, 50, .036, 10, false]} /><meshStandardMaterial color={black} /></mesh>
 <mesh position={[2.03, -2.22, 1]} rotation={[.8, .4, .1]}><torusGeometry args={[.26, .103, 24, 48]} /><meshStandardMaterial color={orange} /></mesh>
 <mesh position={[-1.73, 2.54, 0]}><sphereGeometry args={[.19, 32, 32]} /><meshStandardMaterial color={orange} metalness={.3} roughness={.25} /></mesh>
 </group>;
}
export default function Scene({
  ok,
  paused,
  ready
}: {
  ok: boolean;
  paused: boolean;
  ready: () => void;
}) {
  return <Canvas orthographic camera={{
    position: [0, 0, 12],
    zoom: 77
  }} dpr={[1, 1.65]} frameloop={paused ? 'demand' : 'always'} onCreated={({
    camera,
    size
  }) => {
    camera.zoom = size.width / 9.6;
    camera.updateProjectionMatrix();
    ready();
  }} gl={{
    antialias: true,
    alpha: true
  }}>
 <ambientLight intensity={1.42} /><directionalLight position={[-4, 6, 4]} intensity={2.65} /><directionalLight position={[4, 1, -3]} intensity={2.2} color="#ffe5ca" />
 <Rig ok={ok} paused={paused} /></Canvas>;
}
