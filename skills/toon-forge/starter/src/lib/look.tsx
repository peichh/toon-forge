// Looks: one filter stack that turns any 2D art (flat / slim / refchar / anime characters, sets) or a whole frame
// (3D canvas included) into watercolour, gouache or an anime cel finish. A look is plain data (LookSpec), so it can
// be a preset from LOOKS, hand-tuned, or measured from a reference image (scripts/styleref.py → style.json → lookFromStyle).
//   inside an <svg>:  <Look look="watercolor">…art…</Look>
//   a whole frame:    <LookFrame look={LOOKS.animeFilm}>…any children, 2D or 3D…</LookFrame>
// Deterministic: noise is seeded; `boil` redraws the edges every n frames, 0 keeps them still.
import React, { useId } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';

export type LookSpec = {
  /** px the edges wander (hand / brush wobble) */ wobble?: number;
  /** frames per redraw of the wobble; 0 = still */ boil?: number;
  /** px of softness inside the paint (wet edge) */ bleed?: number;
  /** 0..1 pigment pooled along edges: the dark rim of a dried wash */ edge?: number;
  /** 0..1 fine pigment grain settling into the paper */ granulate?: number;
  /** 0..1 large light and dark patches inside a wash (wet-in-wet backruns) */ bloom?: number;
  /** 0..1 blotchy pigment at brush-mark size: the mottled surface of a wash on rough paper */ mottle?: number;
  /** 0..1 gaps where the paper shows through a dry stroke (crayon, pencil, dry brush) */ rough?: number;
  /** px of drop shadow under every shape (paper cut-out, stickers) */ shadow?: number;
  /** 0..1 printed dot screen over the mid and dark tones (manga screentone, comics) */ halftone?: number;
  /** tone steps per channel for hard cel bands; 0 = smooth */ posterize?: number;
  /** 0..1 glow around the brightest areas */ glow?: number;
  /** 0..1 moving film grain */ grain?: number;
  /** 1 = unchanged */ saturate?: number;
  /** 1 = unchanged */ contrast?: number;
  /** colour laid over everything, with tintAmount 0..1 */ tint?: string; tintAmount?: number;
  /** 0..1 how much lighter the darks get (paper showing through; faded print) */ lift?: number;
  /** paper colour for LookFrame / LookPaper; null = none */ paper?: string | null;
  /** palette measured from a reference (styleref.py): use with pick() for flats */ palette?: string[];
  /** line colour and weight suggested by a reference */ line?: { color: string; weight: number };
};

export const LOOKS = {
  /** loose storybook watercolour: wandering edges, strong pigment rim, visible grain */
  watercolor: { wobble: 5, boil: 4, bleed: 1.2, edge: 0.55, granulate: 0.45, bloom: 0.4, saturate: 0.92, lift: 0.1, paper: '#F6EFE2' },
  /** semi-realistic watercolour illustration: controlled edges, layered glazes, soft light */
  watercolorReal: { wobble: 2, boil: 0, bleed: 1.6, edge: 0.35, granulate: 0.3, bloom: 0.25, saturate: 0.85, contrast: 0.96, lift: 0.08, glow: 0.12, paper: '#F4EEE4' },
  /** opaque gouache: flat matte paint, little rim, a dry texture */
  gouache: { wobble: 2.5, boil: 3, bleed: 0.4, edge: 0.12, granulate: 0.28, saturate: 1.02, paper: '#EFE7D8' },
  /** clean TV anime cel: hard bands, crisp line, no texture */
  animeCel: { posterize: 0, saturate: 1.08, contrast: 1.04, glow: 0.08 },
  /** feature-film anime: luminous highlights, soft air, rich colour */
  animeFilm: { saturate: 1.18, contrast: 1.06, glow: 0.45, tint: '#FFE9C8', tintAmount: 0.1, grain: 0.05 },
  /** hand-painted cel of the 1990s: muted, warm, grainy, slightly soft */
  anime90s: { saturate: 0.82, contrast: 0.94, lift: 0.07, grain: 0.22, bleed: 0.5, glow: 0.18, tint: '#F2D9B0', tintAmount: 0.14 },
  /** romance / shoujo: pale, airy, glowing */
  shoujo: { saturate: 0.9, contrast: 0.92, lift: 0.12, glow: 0.55, tint: '#FFDDEA', tintAmount: 0.16 },
  /** action / shonen: punchy contrast and colour */
  shonen: { saturate: 1.25, contrast: 1.16, glow: 0.15 },
  /** slice-of-life pastel */
  pastel: { saturate: 0.78, contrast: 0.9, lift: 0.14, glow: 0.2, tint: '#FFF4E0', tintAmount: 0.1 },
  /** thin ink line + watercolour that pools and mottles; made for outlined figures (SlimLook.outline) */
  inkWash: { wobble: 1.2, bleed: 0.45, edge: 0.3, mottle: 0.45, granulate: 0.22, bloom: 0.2, saturate: 0.9, lift: 0.04, paper: '#F3EBDD' },
  /** graphite sketch: nearly no colour, grainy strokes, the paper showing through */
  pencil: { wobble: 1.5, boil: 3, rough: 0.75, granulate: 0.4, saturate: 0.1, contrast: 0.92, lift: 0.26, paper: '#F7F3EA' },
  /** wax crayon: waxy gaps, wandering edges, bright colour */
  crayon: { wobble: 3.2, boil: 3, rough: 1, granulate: 0.3, saturate: 1.12, paper: '#FBF6EC' },
  /** paper cut-out: flat shapes lifted off the page by a shadow */
  cutout: { shadow: 6, granulate: 0.14, saturate: 0.96, paper: '#EDE6DA' },
  /** black-and-white manga page with screentone */
  manga: { saturate: 0, contrast: 1.35, halftone: 0.85 },
  /** printed comic: few flat tones, strong colour, a light dot screen */
  comic: { posterize: 5, saturate: 1.3, contrast: 1.1, halftone: 0.3 },
  /** old print: faded, warm, grainy */
  vintage: { saturate: 0.35, contrast: 0.92, lift: 0.1, tint: '#E8C89A', tintAmount: 0.3, grain: 0.25 },
} satisfies Record<string, LookSpec>;
export type LookName = keyof typeof LOOKS;

const hex = (c: string): [number, number, number] => {
  const m = c.replace('#', ''); const v = m.length === 3 ? m.split('').map((x) => x + x).join('') : m;
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255) as [number, number, number];
};
const toHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
/** Mix two colours (t 0..1) */
export const mixHex = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
/** Cel shadow of a colour: darker, and pushed toward a cool or warm shade colour instead of grey. */
export const shade = (c: string, amount = 0.28, toward = '#5B4B8A') => mixHex(c, toward, amount);
/** Cel highlight of a colour */
export const tintUp = (c: string, amount = 0.3, toward = '#FFF6E0') => mixHex(c, toward, amount);
/** Nearest palette colour (for snapping a design to a reference palette). */
export const pick = (palette: string[], c: string) => {
  const C = hex(c);
  return palette.reduce((best, p) => { const P = hex(p); const d = (P[0] - C[0]) ** 2 + (P[1] - C[1]) ** 2 + (P[2] - C[2]) ** 2; return d < best[1] ? [p, d] as [string, number] : best; }, [palette[0], 9] as [string, number])[0];
};

type Style = { look?: Partial<LookSpec>; palette?: { hex: string }[] | string[]; line?: { color: string; weight: number } };
/** style.json from scripts/styleref.py → LookSpec (its `look` block, plus palette and line). */
export const lookFromStyle = (style: Style, over: Partial<LookSpec> = {}): LookSpec => ({
  ...(style.look ?? {}),
  palette: (style.palette ?? []).map((p) => (typeof p === 'string' ? p : p.hex)),
  line: style.line,
  ...over,
});

const resolve = (look: LookSpec | LookName): LookSpec => (typeof look === 'string' ? LOOKS[look] : look);
const clean = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '');

/** The filter itself (put inside <defs>). Exported so several groups can share one filter by id. */
export const LookFilter: React.FC<{ id: string; look: LookSpec | LookName; seed?: number; frame?: number }> = ({ id, look, seed = 7, frame = 0 }) => {
  const L = resolve(look);
  const { wobble = 0, boil = 0, bleed = 0, edge = 0, granulate = 0, bloom = 0, posterize = 0, glow = 0, grain = 0, saturate = 1, contrast = 1, tint, tintAmount = 0, lift = 0, mottle = 0, rough = 0, shadow = 0, halftone = 0 } = L;
  const n: React.ReactNode[] = [];
  let cur = 'SourceGraphic';
  const step = (name: string, el: React.ReactElement<{ result?: string }>) => { n.push(React.cloneElement(el, { key: name, result: name })); cur = name; };
  if (shadow > 0) step('shd', <feDropShadow in={cur} dx={shadow * 0.5} dy={shadow} stdDeviation={shadow * 0.55} floodColor="#2A1E14" floodOpacity={0.36} />);
  if (wobble > 0) {
    const s = seed + (boil ? Math.floor(frame / boil) * 13 : 0);
    n.push(<feTurbulence key="wn" type="fractalNoise" baseFrequency="0.022" numOctaves={3} seed={s % 997} result="wn" />);
    step('wob', <feDisplacementMap in={cur} in2="wn" scale={wobble * 2} xChannelSelector="R" yChannelSelector="G" />);
  }
  if (bleed > 0) step('soft', <feGaussianBlur in={cur} stdDeviation={bleed} />);
  if (edge > 0) { // unsharp mask at a wide radius: paint gets darker toward its own edges, like pigment carried out by drying water
    n.push(<feGaussianBlur key="eb" in={cur} stdDeviation={9} result="eb" />);
    step('rim', <feComposite in={cur} in2="eb" operator="arithmetic" k1={0} k2={1 + edge} k3={-edge} k4={0} />);
  }
  // Pigment noise multiplies the paint by a value in (1 - s .. 1): darker specks only, so thin washes keep their colour.
  const pigment = (key: string, freq: string, oct: number, sd: number, st: number) => {
    n.push(<feTurbulence key={key + 'n'} type="fractalNoise" baseFrequency={freq} numOctaves={oct} seed={sd} result={key + 'n'} />);
    n.push(<feColorMatrix key={key + 'g'} in={key + 'n'} type="matrix" values={`0 0 0 ${2 * st} ${1 - 1.5 * st}  0 0 0 ${2 * st} ${1 - 1.5 * st}  0 0 0 ${2 * st} ${1 - 1.5 * st}  0 0 0 0 1`} result={key + 'g'} />);
    step(key, <feComposite in={cur} in2={key + 'g'} operator="arithmetic" k1={1} k2={0} k3={0} k4={0} />);
  };
  if (bloom > 0) pigment('blm', '0.006 0.009', 3, seed + 3, bloom * 0.45);
  if (mottle > 0) pigment('mot', '0.085', 2, seed + 9, mottle * 0.55);
  if (rough > 0) {
    const t = 0.2 + rough * 0.12;
    n.push(<feTurbulence key="rn" type="fractalNoise" baseFrequency="0.5 0.32" numOctaves={2} seed={seed + 11} result="rn" />);
    n.push(<feColorMatrix key="rm" in="rn" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 9 ${0.5 - 9 * t}`} result="rm" />);
    step('rgh', <feComposite in={cur} in2="rm" operator="in" />);
  }
  if (granulate > 0) pigment('gran', '0.6', 2, seed + 5, granulate * 0.5);
  if (saturate !== 1) step('sat', <feColorMatrix in={cur} type="saturate" values={String(saturate)} />);
  if (contrast !== 1 || lift > 0) {
    const sl = contrast * (1 - lift), ic = 0.5 - contrast * 0.5 + lift;
    step('con', <feComponentTransfer in={cur}>{['R', 'G', 'B'].map((c) => React.createElement(`feFunc${c}`, { key: c, type: 'linear', slope: sl, intercept: ic * 0.999 }))}</feComponentTransfer>);
    if (lift > 0 || contrast < 1) { n.push(<feComposite key="cona" in="con" in2="SourceAlpha" operator="in" result="conk" />); cur = 'conk'; }
  }
  if (posterize >= 2) {
    const table = Array.from({ length: posterize }, (_, i) => (i / (posterize - 1)).toFixed(3)).join(' ');
    step('post', <feComponentTransfer in={cur}>{['R', 'G', 'B'].map((c) => React.createElement(`feFunc${c}`, { key: c, type: 'discrete', tableValues: table }))}</feComponentTransfer>);
  }
  if (tint && tintAmount > 0) {
    const [r, g, b] = hex(tint); const a = tintAmount;
    step('tin', <feColorMatrix in={cur} type="matrix" values={`${1 - a + a * r} 0 0 0 0  0 ${1 - a + a * g} 0 0 0  0 0 ${1 - a + a * b} 0 0  0 0 0 1 0`} />);
  }
  if (halftone > 0) {
    const base = cur, dot = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="7" height="7"><circle cx="1.75" cy="1.75" r="1.35"/><circle cx="5.25" cy="5.25" r="1.35"/></svg>');
    n.push(<feImage key="hi" href={dot} x={0} y={0} width={7} height={7} result="hi" />);
    n.push(<feTile key="ht" in="hi" result="ht" />);
    n.push(<feColorMatrix key="hm" in={base} type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.7 -5.7 -0.6 0 5.6" result="hm" />);
    n.push(<feComposite key="hc" in="ht" in2="hm" operator="in" result="hc" />);
    n.push(<feComposite key="hk" in="hc" in2={base} operator="in" result="hk" />);
    n.push(<feComponentTransfer key="ha" in="hk" result="ha"><feFuncA type="linear" slope={halftone * 0.7} /></feComponentTransfer>);
    n.push(<feMerge key="hmg" result="hft"><feMergeNode in={base} /><feMergeNode in="ha" /></feMerge>); cur = 'hft';
  }
  if (glow > 0) {
    const base = cur;
    n.push(<feColorMatrix key="gl" in={base} type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  1.4 1.4 1.4 0 -2.9" result="gl" />);
    n.push(<feGaussianBlur key="gb" in="gl" stdDeviation={18} result="gb" />);
    n.push(<feComponentTransfer key="ga" in="gb" result="ga"><feFuncA type="linear" slope={glow * 1.6} /></feComponentTransfer>);
    step('glo', <feBlend in="ga" in2={base} mode="screen" />);
  }
  if (grain > 0) {
    const base = cur;
    n.push(<feTurbulence key="fn" type="fractalNoise" baseFrequency="1.1" numOctaves={1} seed={(seed + frame * 7) % 991} result="fn" />);
    n.push(<feColorMatrix key="fg" in="fn" type="matrix" values="0 0 0 1.4 -0.2  0 0 0 1.4 -0.2  0 0 0 1.4 -0.2  0 0 0 0 1" result="fg" />);
    step('grn', <feComposite in={base} in2="fg" operator="arithmetic" k1={grain} k2={1 - grain * 0.5} k3={0} k4={0} />);
  }
  if (!n.length) n.push(<feOffset key="id" in="SourceGraphic" dx={0} dy={0} />);
  return <filter id={id} x="-6%" y="-6%" width="112%" height="112%" colorInterpolationFilters="sRGB">{n}</filter>;
};

/** Apply a look to a group inside an <svg>. */
export const Look: React.FC<{ look: LookSpec | LookName; seed?: number; children: React.ReactNode }> = ({ look, seed = 7, children }) => {
  const f = useCurrentFrame(); const id = 'lk' + clean(useId());
  return <g filter={`url(#${id})`}><defs><LookFilter id={id} look={look} seed={seed} frame={f} /></defs>{children}</g>;
};

/** Paper under a painted frame: colour, fibres, grain, a soft darker border. Static on purpose. */
export const LookPaper: React.FC<{ color?: string; grain?: number; seed?: number }> = ({ color = '#F6EFE2', grain = 0.2, seed = 11 }) => {
  const id = 'lp' + clean(useId());
  return (
    <AbsoluteFill>
      <svg width="100%" height="100%">
        <defs>
          <filter id={id} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.01 0.045" numOctaves={4} seed={seed} result="fib" />
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves={2} seed={seed + 1} result="gr" />
            <feBlend in="fib" in2="gr" mode="multiply" result="mix" />
            <feColorMatrix in="mix" type="matrix" values={`0 0 0 0 0.36  0 0 0 0 0.29  0 0 0 0 0.2  -${grain * 2} 0 0 0 ${grain * 1.1}`} />
          </filter>
          <radialGradient id={id + 'v'} cx="50%" cy="46%" r="78%"><stop offset="62%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#4A3418" stopOpacity={0.16} /></radialGradient>
        </defs>
        <rect width="100%" height="100%" fill={color} />
        <rect width="100%" height="100%" filter={`url(#${id})`} />
        <rect width="100%" height="100%" fill={`url(#${id}v)`} />
      </svg>
    </AbsoluteFill>
  );
};

/** Apply a look to everything inside (HTML, SVG and 3D canvases). Paper goes underneath when the look has one. */
export const LookFrame: React.FC<{ look: LookSpec | LookName; seed?: number; paper?: boolean; children: React.ReactNode }> = ({ look, seed = 7, paper = true, children }) => {
  const f = useCurrentFrame(); const id = 'lf' + clean(useId()); const L = resolve(look);
  return (
    <AbsoluteFill>
      {paper && L.paper ? <LookPaper color={L.paper} seed={seed + 4} /> : null}
      <svg width={0} height={0} style={{ position: 'absolute' }}><defs><LookFilter id={id} look={L} seed={seed} frame={f} /></defs></svg>
      <AbsoluteFill style={{ filter: `url(#${id})`, mixBlendMode: paper && L.paper ? 'multiply' : undefined }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * Paint arriving on the paper: children are revealed by a wet, uneven front spreading from (cx, cy).
 * t 0..1 (drive it with interpolate over 20-40 frames). Inside an <svg>; r = radius that covers the art.
 */
export const PaintIn: React.FC<{ t: number; cx: number; cy: number; r: number; seed?: number; children: React.ReactNode }> = ({ t, cx, cy, r, seed = 3, children }) => {
  const id = 'pi' + clean(useId());
  const k = interpolate(t, [0, 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (k >= 1) return <>{children}</>;
  return (
    <g mask={`url(#${id}m)`}>
      <defs>
        <filter id={id} x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves={3} seed={seed} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={r * 0.35} xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation={r * 0.035} />
        </filter>
        <mask id={id + 'm'} maskUnits="userSpaceOnUse" x={cx - r * 2} y={cy - r * 2} width={r * 4} height={r * 4}>
          <circle cx={cx} cy={cy} r={r * 1.35 * (1 - (1 - k) ** 2)} fill="#fff" filter={`url(#${id})`} />
        </mask>
      </defs>
      <g opacity={Math.min(1, 0.35 + k * 1.4)}>{children}</g>
    </g>
  );
};

/** Seeded drops of paint flicked off the brush around (x, y). */
export const Splatter: React.FC<{ x: number; y: number; r?: number; n?: number; color: string; seed?: number; opacity?: number }> = ({ x, y, r = 120, n = 14, color, seed = 1, opacity = 0.55 }) => {
  let a = (seed * 2654435761) >>> 0;
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return <g opacity={opacity}>{Array.from({ length: n }, (_, i) => { const an = rnd() * Math.PI * 2, d = r * (0.25 + rnd() ** 0.6 * 0.75), s = 2 + rnd() ** 3 * 13; return <ellipse key={i} cx={x + Math.cos(an) * d} cy={y + Math.sin(an) * d} rx={s} ry={s * (0.7 + rnd() * 0.5)} fill={color} />; })}</g>;
};

/** A block of wash behind a figure or a title: soft, ragged edges, uneven inside. Inside an <svg>, under a watercolour look. */
export const WashBlock: React.FC<{ x: number; y: number; width: number; height: number; color: string; opacity?: number; seed?: number; ragged?: number }> = ({ x, y, width: w, height: h, color, opacity = 0.6, seed = 1, ragged = 22 }) => {
  const id = 'wb' + clean(useId());
  return (
    <g opacity={opacity}>
      <defs>
        <filter id={id} filterUnits="userSpaceOnUse" x={x - ragged * 2} y={y - ragged * 2} width={w + ragged * 4} height={h + ragged * 4}>
          <feTurbulence type="fractalNoise" baseFrequency="0.02 0.035" numOctaves={3} seed={seed} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={ragged * 1.6} xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation={1.6} />
        </filter>
      </defs>
      <rect x={x} y={y} width={w} height={h} rx={ragged * 0.4} fill={color} filter={`url(#${id})`} />
    </g>
  );
};
