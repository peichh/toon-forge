// Scene props for the toon 3D kit: furniture, office objects, interior shells, window walls with a real city
// behind the glass, ceiling lights and light shafts — everything cel-shaded with ink outlines so props and
// characters share one look. Copied into src/lib/props.tsx by `forge.py init --caps props`.
// Every prop is parameterized (colours, seed) and static or frame-driven only. Units are metres at character scale.
// RULE: no ink outline (ol=0) on large thin panels (table tops, cabinet sides, wall pieces): the inverted hull
// covers them in black at grazing angles with swangle. Ink belongs on compact volumetric parts (books, cups, pots).
import React from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { Part, toon, ink, rbox, cyl, sphere, cone, tube } from './toon';
import { rand } from './noise';

type V3 = [number, number, number];
const R = (d: number) => (d * Math.PI) / 180;
const G = new Map<string, THREE.BufferGeometry>();
const g = (k: string, make: () => THREE.BufferGeometry) => { if (!G.has(k)) G.set(k, make()); return G.get(k)!; };

export const BOOK_COLS = ['#D95F43', '#E8B23C', '#4E8FBF', '#5FA06A', '#9B6BD3', '#E8E2D4', '#C94F6D', '#3E6E8E', '#E28B3C', '#7A5195'];
const PAGES = '#F2ECDC';

// ---------- books and paper ----------
/** One book, spine facing +z: cover with a lighter title band, page block visible on top and the spine side. */
export const Book: React.FC<{ w?: number; h?: number; d?: number; color?: string; band?: string; position?: V3; rotation?: V3; lying?: boolean }> =
  ({ w = 0.24, h = 0.045, d = 0.17, color = '#D95F43', band = '#F2ECDC', position, rotation }) => (
    <group position={position} rotation={rotation}>
      <Part geo={rbox(w, h, d, 0.006)} color={color} ol={0.006} />
      <Part geo={rbox(w - 0.03, h - 0.016, d - 0.024, 0.003)} color={PAGES} ol={0} position={[0.009, 0.001, 0]} />
      <Part geo={rbox(w * 0.24, h + 0.004, d + 0.004, 0.002)} color={band} ol={0} position={[-w * 0.3, 0, 0]} />
    </group>
  );

/** Height of a BookStack with the same n and seed, so scenes can place things on top. */
export const stackHeight = (n: number, seed: number) => {
  let y = 0;
  for (let i = 0; i < n; i++) y += 0.035 + rand(seed, i) * 0.022;
  return y;
};
/** Vertical pile of books, slightly fanned with a lean that grows with height. seed varies sizes, colours and order. */
export const BookStack: React.FC<{ n?: number; seed?: number; lean?: number; position?: V3; scale?: number; rotation?: V3 }> =
  ({ n = 12, seed = 1, lean = 0.5, position, scale = 1, rotation }) => {
    const books = [];
    let y = 0;
    for (let i = 0; i < n; i++) {
      const h = 0.035 + rand(seed, i) * 0.022, w = 0.2 + rand(seed, i + 40) * 0.09, d = 0.15 + rand(seed, i + 80) * 0.05;
      const dx = (rand(seed, i + 120) - 0.5) * 0.024 + (i / n) * lean * 0.05, dz = (rand(seed, i + 160) - 0.5) * 0.02;
      const rot = (rand(seed, i + 200) - 0.5) * 0.17 + (i / n) * lean * 0.22;
      const col = BOOK_COLS[Math.floor(rand(seed, i + 240) * BOOK_COLS.length)];
      books.push(<group key={i} position={[dx, y + h / 2, dz]} rotation={[0, rot, 0]}>
        <Book w={w} h={h} d={d} color={col} band={rand(seed, i + 280) < 0.3 ? '#EFE8D2' : rand(seed, i + 300) < 0.5 ? '#E8C85A' : BOOK_COLS[Math.floor(rand(seed, i + 320) * BOOK_COLS.length)]} />
      </group>);
      y += h;
    }
    return <group position={position} scale={scale} rotation={rotation}>{books}</group>;
  };

/** A short horizontal row of upright books for shelves, with a leaning end book. */
export const BookRow: React.FC<{ n?: number; seed?: number; width?: number; position?: V3; rotation?: V3 }> =
  ({ n = 7, seed = 3, width = 0.5, position, rotation }) => (
    <group position={position} rotation={rotation}>
      {[...Array(n)].map((_, i) => {
        const t = width / n, h = 0.2 + rand(seed, i) * 0.07, leanB = i === n - 1 && rand(seed, i + 50) < 0.5;
        return <group key={i} position={[-width / 2 + t * (i + 0.5), h / 2, 0]} rotation={[0, 0, leanB ? -0.22 : 0]}>
          <Part geo={rbox(t * 0.86, h, 0.15, 0.006)} color={BOOK_COLS[Math.floor(rand(seed, i + 9) * BOOK_COLS.length)]} ol={0.005} />
          <Part geo={rbox(t * 0.87, h * 0.14, 0.152, 0.002)} color="#EFE8D2" ol={0} position={[0, h * 0.22, 0]} />
        </group>;
      })}
    </group>
  );

/** A small messy stack of loose paper sheets. */
export const Papers: React.FC<{ n?: number; seed?: number; position?: V3; rotation?: V3; size?: [number, number] }> =
  ({ n = 8, seed = 5, position, rotation, size = [0.21, 0.3] }) => (
    <group position={position} rotation={rotation}>
      {[...Array(n)].map((_, i) => (
        <Part key={i} geo={rbox(size[0], 0.0025, size[1], 0)} color="#F5F1E6" ol={0.002}
          position={[(rand(seed, i) - 0.5) * 0.03, i * 0.0028, (rand(seed, i + 30) - 0.5) * 0.03]}
          rotation={[0, (rand(seed, i + 60) - 0.5) * 0.35, 0]} />
      ))}
    </group>
  );

// ---------- office furniture ----------
/** Office desk: wooden top, a drawer pedestal on the right and a modesty panel. Width/depth in metres. */
export const OfficeDesk: React.FC<{ w?: number; d?: number; color?: string; top?: string; position?: V3; rotation?: V3; pedestal?: 'right' | 'left' | 'none' }> =
  ({ w = 1.6, d = 0.75, color = '#6E4A3A', top = '#8A5F49', position, rotation, pedestal = 'right' }) => {
    const px = pedestal === 'right' ? w / 2 - 0.24 : -w / 2 + 0.24;
    return (
      <group position={position} rotation={rotation}>
        <Part geo={rbox(w, 0.045, d, 0.015)} color={top} ol={0} position={[0, 0.74, 0]} />
        {pedestal !== 'none' && <group position={[px, 0.36, 0]}>
          <Part geo={rbox(0.42, 0.68, d - 0.06, 0.012)} color={color} />
          {[0.52, 0.32, 0.12].map((y, i) => <group key={i} position={[0, y, d / 2 - 0.028]}>
            <Part geo={rbox(0.36, 0.16, 0.012, 0.005)} color={top} ol={0} />
            <Part geo={rbox(0.12, 0.018, 0.018, 0.006)} color="#3A2A24" ol={0} position={[0, 0.02, 0.012]} />
          </group>)}
        </group>}
        <Part geo={rbox(w - (pedestal !== 'none' ? 0.55 : 0.1), 0.5, 0.03, 0.008)} color={color} ol={0} position={[pedestal === 'right' ? -0.22 : pedestal === 'left' ? 0.22 : 0, 0.47, -d / 2 + 0.05]} />
        <Part geo={rbox(0.05, 0.72, d - 0.08, 0.01)} color={color} position={[pedestal === 'right' ? -w / 2 + 0.05 : pedestal === 'left' ? w / 2 - 0.05 : -w / 2 + 0.05, 0.37, 0]} />
        {pedestal === 'none' && <Part geo={rbox(0.05, 0.72, d - 0.08, 0.01)} color={color} position={[w / 2 - 0.05, 0.37, 0]} />}
      </group>
    );
  };

/** Office swivel chair: seat, backrest, armrests, gas lift, five-star base with casters. */
export const OfficeChair: React.FC<{ color?: string; position?: V3; rotation?: V3; scale?: number }> =
  ({ color = '#33353E', position, rotation, scale = 1 }) => (
    <group position={position} rotation={rotation} scale={scale}>
      <Part geo={rbox(0.46, 0.07, 0.44, 0.03)} color={color} position={[0, 0.48, 0]} />
      <group position={[0, 0.52, -0.2]} rotation={[R(-8), 0, 0]}>
        <Part geo={rbox(0.44, 0.5, 0.07, 0.04)} color={color} position={[0, 0.3, 0]} />
      </group>
      {[-1, 1].map((s) => <group key={s} position={[s * 0.26, 0.48, 0]}>
        <Part geo={rbox(0.05, 0.05, 0.3, 0.015)} color="#23252C" ol={0.008} position={[0, 0.14, -0.02]} />
        <Part geo={rbox(0.04, 0.12, 0.04, 0.01)} color="#23252C" ol={0.006} position={[0, 0.06, -0.14]} />
      </group>)}
      <Part geo={cyl(0.025, 0.025, 0.36)} color="#8A8F98" ol={0.006} position={[0, 0.27, 0]} />
      {[...Array(5)].map((_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return <group key={i} rotation={[0, a, 0]}>
          <Part geo={rbox(0.05, 0.03, 0.3, 0.012)} color="#23252C" ol={0.006} position={[0, 0.075, 0.14]} rotation={[R(-6), 0, 0]} />
          <Part geo={sphere(0.032)} color="#1A1C22" ol={0.005} position={[0, 0.034, 0.27]} scale={[0.8, 0.8, 1.1]} />
        </group>;
      })}
    </group>
  );

/** 4-drawer filing cabinet with label holders. */
export const FilingCabinet: React.FC<{ color?: string; position?: V3; rotation?: V3; drawers?: number }> =
  ({ color = '#4A4E58', position, rotation, drawers = 3 }) => (
    <group position={position} rotation={rotation}>
      <Part geo={rbox(0.5, 0.36 * drawers + 0.06, 0.6, 0.015)} color={color} position={[0, (0.36 * drawers + 0.06) / 2, 0]} />
      {[...Array(drawers)].map((_, i) => {
        const y = 0.36 * drawers - 0.18 - i * 0.36 + 0.03;
        return <group key={i} position={[0, y, 0.3]}>
          <Part geo={rbox(0.44, 0.3, 0.015, 0.006)} color={new THREE.Color(color).multiplyScalar(1.12).getStyle()} ol={0} />
          <Part geo={rbox(0.16, 0.03, 0.02, 0.008)} color="#C9CDD4" ol={0} position={[0, 0.06, 0.012]} />
          <Part geo={rbox(0.1, 0.045, 0.012, 0.003)} color="#E8E4D8" ol={0} position={[0, -0.04, 0.01]} />
        </group>;
      })}
    </group>
  );

/** Cup with pens/pencils sticking out. */
export const PenCup: React.FC<{ position?: V3; rotation?: V3; seed?: number }> = ({ position, rotation, seed = 2 }) => (
  <group position={position} rotation={rotation}>
    <Part geo={cyl(0.035, 0.03, 0.09)} color="#3E6E8E" position={[0, 0.045, 0]} />
    {[...Array(4)].map((_, i) => {
      const a = rand(seed, i) * Math.PI * 2, r = rand(seed, i + 10) * 0.014;
      return <Part key={i} geo={cyl(0.004, 0.004, 0.12)} color={BOOK_COLS[Math.floor(rand(seed, i + 20) * BOOK_COLS.length)]} ol={0.002}
        position={[Math.cos(a) * r, 0.11, Math.sin(a) * r]} rotation={[(rand(seed, i + 30) - 0.5) * 0.3, 0, (rand(seed, i + 40) - 0.5) * 0.3]} />;
    })}
  </group>
);

/** Mug with a torus handle. */
export const Mug: React.FC<{ color?: string; position?: V3; rotation?: V3 }> = ({ color = '#E8574B', position, rotation }) => (
  <group position={position} rotation={rotation}>
    <Part geo={cyl(0.04, 0.034, 0.1)} color={color} position={[0, 0.05, 0]} />
    <mesh geometry={g('mug-h', () => new THREE.TorusGeometry(0.028, 0.007, 8, 20, Math.PI))} material={toon(color)} position={[0.045, 0.05, 0]} rotation={[0, 0, -Math.PI / 2]} />
    <Part geo={cyl(0.033, 0.033, 0.004)} color="#5A3A2A" ol={0} position={[0, 0.095, 0]} />
  </group>
);

/** Open laptop; the screen glows with fake content stripes (chat/log lines). scale 1 ≈ 13-inch. */
export const Laptop: React.FC<{ position?: V3; rotation?: V3; scale?: number; open?: number; screen?: string; body?: string; glow?: number; lines?: number }> =
  ({ position, rotation, scale = 1, open = 100, screen = '#20293E', body = '#C9CDD4', glow = 0.55, lines = 7 }) => (
    <group position={position} rotation={rotation} scale={scale}>
      <Part geo={rbox(0.32, 0.014, 0.22, 0.005)} color={body} ol={0.006} position={[0, 0.007, 0]} />
      <group position={[0, 0.012, -0.105]} rotation={[R(-open), 0, 0]}>
        <Part geo={rbox(0.32, 0.21, 0.01, 0.005)} color={body} ol={0.006} position={[0, 0.105, 0]} />
        <group position={[0, 0.105, 0.007]}>
          <Part geo={rbox(0.295, 0.185, 0.004, 0.002)} color={screen} glow={glow} ol={0} />
          {[...Array(lines)].map((_, i) => {
            const long = rand(7, i) < 0.55, y = 0.062 - i * 0.0195, x = long ? -0.035 : -0.075;
            return <Part key={i} geo={rbox(long ? 0.19 : 0.11, 0.009, 0.002, 0.001)} color={rand(7, i + 20) < 0.3 ? '#E8B23C' : '#8FB8D9'} glow={glow * 0.9} ol={0} position={[x, y, 0.003]} />;
          })}
        </group>
      </group>
    </group>
  );

/** Anglepoise-style desk lamp with a warm glowing head. */
export const DeskLamp: React.FC<{ position?: V3; rotation?: V3; color?: string; on?: boolean }> =
  ({ position, rotation, color = '#3A3E48', on = true }) => (
    <group position={position} rotation={rotation}>
      <Part geo={cyl(0.06, 0.07, 0.025)} color={color} position={[0, 0.012, 0]} />
      <Part geo={cyl(0.008, 0.008, 0.3)} color={color} ol={0.004} position={[0, 0.16, 0]} rotation={[0, 0, 0.35]} />
      <group position={[0.1, 0.3, 0]} rotation={[0, 0, -0.5]}>
        <Part geo={cyl(0.007, 0.007, 0.26)} color={color} ol={0.004} position={[0, 0.12, 0]} />
        <group position={[0, 0.26, 0]} rotation={[0, 0, 1.9]}>
          <Part geo={cone(0.055, 0.09)} color={color} position={[0, 0.03, 0]} rotation={[Math.PI, 0, 0]} />
          <Part geo={sphere(0.02)} color="#FFE7B0" glow={on ? 1.4 : 0} ol={0} position={[0, -0.005, 0]} />
        </group>
      </group>
      {on && <pointLight position={[0.14, 0.5, 0]} intensity={0.8} distance={1.6} color="#FFD9A0" />}
    </group>
  );

/** Potted plant: tapered pot + a cluster of leaf blobs. seed varies the foliage. */
export const PottedPlant: React.FC<{ position?: V3; rotation?: V3; scale?: number; seed?: number; pot?: string }> =
  ({ position, rotation, scale = 1, seed = 4, pot = '#B06A45' }) => (
    <group position={position} rotation={rotation} scale={scale}>
      <Part geo={cyl(0.14, 0.1, 0.2)} color={pot} position={[0, 0.1, 0]} />
      <Part geo={cyl(0.15, 0.15, 0.03)} color={pot} ol={0.008} position={[0, 0.2, 0]} />
      <Part geo={cyl(0.11, 0.11, 0.015)} color="#4A3626" ol={0} position={[0, 0.205, 0]} />
      {[...Array(7)].map((_, i) => {
        const a = (i / 7) * Math.PI * 2 + rand(seed, i) * 0.5, r = 0.05 + rand(seed, i + 10) * 0.09, h = 0.35 + rand(seed, i + 20) * 0.3;
        const green = ['#4E8A4F', '#5FA060', '#3E7A44'][i % 3];
        return <group key={i} rotation={[0, a, 0]}>
          <Part geo={capsuleLeaf(0.06, h)} color={green} ol={0.006} position={[r * 0.5, 0.2 + h / 2, r * 0.5]} rotation={[(rand(seed, i + 30) - 0.5) * 0.5, 0, (rand(seed, i + 40) - 0.5) * 0.6 + 0.2]} />
        </group>;
      })}
    </group>
  );
const capsuleLeaf = (r: number, len: number) => g(`leaf${r},${len}`, () => {
  const geo = new THREE.CapsuleGeometry(r, len, 4, 10);
  geo.scale(1, 1, 0.35);
  return geo;
});

/** Bookshelf filled with seeded rows of books and a few horizontal stacks. */
export const Bookshelf: React.FC<{ w?: number; h?: number; color?: string; position?: V3; rotation?: V3; seed?: number }> =
  ({ w = 1.2, h = 1.9, color = '#7A5544', position, rotation, seed = 6 }) => {
    const rows = Math.floor(h / 0.42);
    return (
      <group position={position} rotation={rotation}>
        <Part geo={rbox(w, h, 0.28, 0.012)} color={color} position={[0, h / 2, 0]} />
        <Part geo={rbox(w - 0.06, h - 0.06, 0.29, 0.008)} color="#5E4136" ol={0} position={[0, h / 2, -0.005]} />
        {[...Array(rows)].map((_, r) => {
          const y = 0.1 + r * ((h - 0.2) / rows) + 0.04;
          return <group key={r}>
            <Part geo={rbox(w - 0.08, 0.025, 0.26, 0.005)} color={color} ol={0.006} position={[0, y - 0.015, 0.01]} />
            {rand(seed, r) < 0.75
              ? <BookRow n={6 + Math.floor(rand(seed, r + 10) * 5)} seed={seed + r * 3} width={w - 0.24} position={[(rand(seed, r + 20) - 0.5) * 0.08, y, 0.02]} />
              : <BookStack n={4 + Math.floor(rand(seed, r + 30) * 4)} seed={seed + r * 7} lean={0.3} position={[(rand(seed, r + 40) - 0.5) * 0.3, y, 0.03]} scale={0.85} />}
          </group>;
        })}
      </group>
    );
  };

// ---------- interior shell ----------
/** Room shell: floor, walls with baseboards, a ceiling slab. Open at +z (the camera side). Size in metres. */
export const RoomShell: React.FC<{ w?: number; h?: number; d?: number; wall?: string; wallSide?: string; floor?: string; ceiling?: string; base?: string; position?: V3; back?: boolean }> =
  ({ w = 8, h = 3.4, d = 7, wall = '#C9A196', wallSide, floor = '#A97B5F', ceiling = '#E8DFD4', base = '#EFE6DC', position = [0, 0, 0], back = true }) => (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} receiveShadow geometry={g(`rf${w},${d}`, () => new THREE.PlaneGeometry(w, d))} material={toon(floor)} />
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, h, 0]} geometry={g(`rc${w},${d}`, () => new THREE.PlaneGeometry(w, d))} material={toon(ceiling)} />
      {back && <Part geo={rbox(w, h, 0.12, 0)} color={wall} ol={0} position={[0, h / 2, -d / 2]} />}
      <Part geo={rbox(0.12, h, d, 0)} color={wallSide ?? wall} ol={0} position={[-w / 2, h / 2, 0]} />
      <Part geo={rbox(0.12, h, d, 0)} color={wallSide ?? wall} ol={0} position={[w / 2, h / 2, 0]} />
      <Part geo={rbox(w, 0.14, 0.03, 0)} color={base} ol={0} position={[0, 0.07, -d / 2 + 0.065]} />
      {[-1, 1].map((s) => <Part key={s} geo={rbox(0.03, 0.14, d, 0)} color={base} ol={0} position={[s * (w / 2 - 0.065), 0.07, 0]} />)}
    </group>
  );

/** Recessed fluorescent ceiling panel: frame + glowing diffuser. Emits a soft rect of light with a point light. */
export const CeilingPanel: React.FC<{ position?: V3; rotation?: V3; size?: [number, number]; on?: boolean; glow?: number; light?: boolean }> =
  ({ position, rotation, size = [1.1, 0.45], on = true, glow = 1, light = false }) => (
    <group position={position} rotation={rotation}>
      <Part geo={rbox(size[0] + 0.06, 0.03, size[1] + 0.06, 0.008)} color="#E8E2D6" ol={0.003} />
      <mesh geometry={g('cpanel', () => new THREE.PlaneGeometry(1, 1))} position={[0, -0.018, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[size[0], size[1], 1]}>
        <meshBasicMaterial color={on ? '#FFF8E8' : '#C9C4B8'} toneMapped={false} />
      </mesh>
      {[0.32, 0, -0.32].map((x, i) => <mesh key={i} geometry={g('cpanel', () => new THREE.PlaneGeometry(1, 1))} position={[x * size[0], -0.0195, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[size[0] * 0.28, size[1] * 0.88, 1]}>
        <meshBasicMaterial color={on ? '#FFFFFF' : '#D8D2C6'} toneMapped={false} />
      </mesh>)}
      {on && light && <pointLight position={[0, -0.5, 0]} intensity={2.2} distance={5.5} decay={1.6} color="#FFF2DC" />}
    </group>
  );

/** City backdrop for outside windows: simple distant towers with lit windows and a sky-gradient plane behind.
 *  Place 4–10 m behind the window wall; small enough not to need detail. */
export const CityBackdrop: React.FC<{ seed?: number; width?: number; position?: V3; rotation?: V3; day?: boolean; sky?: [string, string] }> =
  ({ seed = 8, width = 30, position = [0, 0, 0], rotation, day = true, sky = ['#A8D4EE', '#D8EFE8'] }) => {
    const skyTex = g(`skytex`, () => new THREE.PlaneGeometry(1, 1));
    const hazeBase = day ? [0xA3, 0xB7, 0xC9] : [0x1A, 0x27, 0x40];
    // far layer: a dense unbroken row of hazy silhouettes so no raw sky stripe shows between near towers
    const far = [...Array(26)].map((_, i) => {
      const bw = 1.1 + rand(seed + 3, i) * 1.6, bh = 3 + rand(seed + 3, i + 30) * 5.5;
      const x = -width / 2 - 2 + (i / 25) * (width + 4) + (rand(seed + 3, i + 50) - 0.5) * 0.8;
      const v = (rand(seed + 3, i + 70) - 0.5) * 14;
      const col = `rgb(${Math.round(hazeBase[0] + v)},${Math.round(hazeBase[1] + v)},${Math.round(hazeBase[2] + v)})`;
      return { bw, bh, x, col };
    });
    const near = [...Array(11)].map((_, i) => {
      const bw = 1.8 + rand(seed, i) * 1.9, bh = 4 + rand(seed, i + 20) * 5.5;
      const x = -width / 2 - 1 + (i / 10) * (width + 2) + (rand(seed, i + 40) - 0.5) * 1.2;
      const z = -1.5 + rand(seed, i + 60) * 1.0, col = ['#6E86A0', '#5B748C', '#7E99B2', '#4E6880', '#647C94'][i % 5];
      const setback = rand(seed, i + 71) < 0.45, antenna = rand(seed, i + 91) < 0.35;
      return { bw, bh, x, z, col, setback, antenna };
    });
    return (
      <group position={position} rotation={rotation}>
        <mesh position={[0, 8, -2.6]} geometry={skyTex} scale={[width * 1.6, 22, 1]}>
          <meshBasicMaterial color={day ? sky[0] : '#131C33'} toneMapped={false} />
        </mesh>
        <mesh position={[0, 3.2, -2.55]} geometry={skyTex} scale={[width * 1.6, 8, 1]}>
          <meshBasicMaterial color={day ? sky[1] : '#1C2947'} toneMapped={false} transparent opacity={0.85} />
        </mesh>
        <mesh position={[0, 5.2, -2.45]} geometry={skyTex} scale={[width * 1.6, 10.5, 1]}>
          <meshBasicMaterial color={day ? '#93A9BE' : '#16223A'} toneMapped={false} />
        </mesh>
        {far.map((t, i) => (
          <mesh key={`f${i}`} geometry={g(`cbd`, () => new THREE.BoxGeometry(1, 1, 1))} position={[t.x, t.bh / 2, -2.3]} scale={[t.bw, t.bh, t.bw * 0.7]}>
            <meshBasicMaterial color={t.col} />
          </mesh>
        ))}
        {near.map((t, i) => (
          <group key={`n${i}`} position={[t.x, 0, t.z]}>
            <mesh geometry={g(`cbd`, () => new THREE.BoxGeometry(1, 1, 1))} position={[0, t.bh / 2, 0]} scale={[t.bw, t.bh, t.bw * 0.8]}><meshBasicMaterial color={t.col} /></mesh>
            {t.setback && <mesh geometry={g(`cbd`, () => new THREE.BoxGeometry(1, 1, 1))} position={[0, t.bh + t.bw * 0.28, 0]} scale={[t.bw * 0.55, t.bw * 0.56, t.bw * 0.55]}><meshBasicMaterial color={t.col} /></mesh>}
            {t.antenna && <mesh geometry={g(`cant`, () => new THREE.CylinderGeometry(0.015, 0.03, 1, 4))} position={[t.bw * 0.18, t.bh + (t.setback ? t.bw * 0.56 : 0) + 0.5, 0]}><meshBasicMaterial color="#3A4A5C" /></mesh>}
            {[...Array(Math.floor(t.bh / 0.85))].map((_, r) => [...Array(Math.max(2, Math.floor(t.bw / 0.42)))].map((_, c) => (
              rand(seed + i, r * 13 + c) < (day ? 0.8 : 0.45)
                ? <mesh key={`${r}-${c}`} geometry={g(`cw`, () => new THREE.PlaneGeometry(0.16, 0.24))} position={[-t.bw / 2 + 0.28 + c * 0.42, 0.7 + r * 0.85, t.bw * 0.4 + 0.006]}>
                  <meshBasicMaterial color={day ? '#C8D9E4' : '#FFD98A'} toneMapped={false} transparent opacity={day ? 0.5 : 0.9} />
                </mesh>
                : null
            )))}
          </group>
        ))}
      </group>
    );
  };

/** Window wall: a wall segment with a grid of window openings, dark mullions and slightly reflective glass.
 *  It is solid only in the frame strips, so whatever is behind it (CityBackdrop) shows through with real parallax. */
export const WindowWall: React.FC<{ w?: number; h?: number; cols?: number; rows?: number; wall?: string; frame?: string; position?: V3; rotation?: V3; sill?: boolean }> =
  ({ w = 6, h = 3.4, cols = 3, rows = 2, wall = '#C9A196', frame = '#3E3A44', position, rotation, sill = true }) => {
    const bottom = 0.9, top = h - 0.35, ww = w - 0.5;
    const paneW = ww / cols, paneH = (top - bottom) / rows;
    const bars = [];
    for (let c = 0; c <= cols; c++) bars.push(<Part key={`v${c}`} geo={rbox(0.07, top - bottom, 0.09, 0.008)} color={frame} ol={0.006} shadow={false} position={[-ww / 2 + c * paneW, bottom + (top - bottom) / 2, 0]} />);
    for (let r = 0; r <= rows; r++) bars.push(<Part key={`h${r}`} geo={rbox(ww, 0.07, 0.09, 0.008)} color={frame} ol={0.006} shadow={false} position={[0, bottom + r * paneH, 0]} />);
    const glass = [];
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      glass.push(<mesh key={`g${c}${r}`} geometry={g(`pane`, () => new THREE.PlaneGeometry(1, 1))} position={[-ww / 2 + (c + 0.5) * paneW, bottom + (r + 0.5) * paneH, 0.01]} scale={[paneW - 0.07, paneH - 0.07, 1]}>
        <meshBasicMaterial color="#CFE4F0" transparent opacity={0.07} toneMapped={false} />
      </mesh>);
    }
    return (
      <group position={position} rotation={rotation}>
        <Part geo={rbox(w, bottom, 0.14, 0)} color={wall} ol={0} shadow={false} position={[0, bottom / 2, -0.02]} />
        <Part geo={rbox(w, h - top, 0.14, 0)} color={wall} ol={0} shadow={false} position={[0, (h + top) / 2, -0.02]} />
        {[-1, 1].map((s) => <Part key={s} geo={rbox((w - ww) / 2, top - bottom, 0.14, 0)} color={wall} ol={0} shadow={false} position={[s * (ww / 2 + (w - ww) / 4), bottom + (top - bottom) / 2, -0.02]} />)}
        {bars}
        {glass}
        {sill && <Part geo={rbox(ww + 0.2, 0.05, 0.2, 0.01)} color="#EFE6DC" ol={0.006} position={[0, bottom - 0.02, 0.04]} />}
      </group>
    );
  };

let shaftTex: THREE.Texture | null = null;
/** Soft-edged beam texture: bright at the top-centre, feathering to nothing at every edge. */
const shaftTexture = () => {
  if (shaftTex) return shaftTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const x = c.getContext('2d')!;
  const img = x.createImageData(64, 256);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 64; i++) {
    const u = i / 63, v = j / 255;
    const ax = Math.sin(u * Math.PI), ay = Math.max(0, 1 - v) * Math.sin(Math.min(1, v * 5) * Math.PI * 0.5);
    const a = Math.pow(ax, 1.6) * Math.pow(ay, 0.8) * 255;
    const k = (j * 64 + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = a;
  }
  x.putImageData(img, 0, 0);
  shaftTex = new THREE.CanvasTexture(c);
  return shaftTex;
};
/** Fake volumetric shaft: slanted soft planes fanning from the window toward the floor. Rotate to match the sun. */
export const LightShaft: React.FC<{ position?: V3; rotation?: V3; length?: number; width?: number; color?: string; opacity?: number }> =
  ({ position, rotation, length = 4.5, width = 1.4, color = '#FFE9C4', opacity = 0.1 }) => (
    <group position={position} rotation={rotation}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} geometry={g(`shaft`, () => new THREE.PlaneGeometry(1, 1))} position={[0, -length / 2 + length * 0.08, 0]} rotation={[R(28), (i - 1) * 0.55, 0]} scale={[width * (1 - i * 0.18), length, 1]}>
          <meshBasicMaterial color={color} map={shaftTexture()} transparent opacity={opacity - i * 0.02} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );

/** Sun patch on the floor where the shaft lands. */
export const SunPatch: React.FC<{ position?: V3; rotation?: V3; size?: [number, number]; color?: string; opacity?: number }> =
  ({ position, rotation, size = [1.6, 2.6], color = '#FFE9C4', opacity = 0.16 }) => (
    <mesh geometry={g(`patch`, () => new THREE.PlaneGeometry(1, 1))} position={position} rotation={[-Math.PI / 2, 0, rotation?.[1] ?? 0]} scale={[size[0], size[1], 1]}>
      <meshBasicMaterial color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );

/** Soft dark contact blob, for under desks/cabinets where cast shadows are thin. */
export const ContactShade: React.FC<{ position?: V3; size?: [number, number]; opacity?: number }> =
  ({ position = [0, 0.003, 0], size = [1, 1], opacity = 0.22 }) => (
    <mesh geometry={g(`cshade`, () => new THREE.CircleGeometry(0.5, 24))} position={position} rotation={[-Math.PI / 2, 0, 0]} scale={[size[0], size[1], 1]}>
      <meshBasicMaterial color="#2A1A14" transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
