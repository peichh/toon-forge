// Anime kit: original anime-style characters as data, plus the screen language of anime (speed lines, impact
// frames, painted skies, petals, glints, emotion marks).
//   const hana = animeSpec({ style: 'shoujo', hair: 'long', hairColor: '#7A4A3A', eye: '#3E8FB0', outfit: 'sailor' });
//   <svg viewBox="0 0 1000 1000"><RefCharacter spec={hana} pose={{ yaw: 0.3, blink, talk, expr: 'smile' }} /></svg>
// animeSpec returns an RCSpec (lib/refchar): one front design that turns, blinks, looks around and talks. It is a
// starting point: change the numbers, add parts (scar, hairpin, glasses) and it stays the same person from every angle.
// Styles are genre conventions, not any studio's or artist's designs. Finish the frame with a look from lib/look.
import React from 'react';
import { interpolate, random } from 'remotion';
import { RefCharacter, type RCPart, type RCSpec } from './refchar';
import { FLAT_REST, type FlatExpr, type FlatPose } from './flat';
import { SlimCharacter, type SlimHand, type SlimLook } from './slim';
import { mixHex, shade, tintUp } from './look';

export type AnimeStyle = 'shonen' | 'shoujo' | 'moe' | 'seinen' | 'chibi' | 'retro';
export type AnimeHair = 'short' | 'spiky' | 'bob' | 'long' | 'twin' | 'ponytail';
export type AnimeOutfit = 'blazer' | 'sailor' | 'hoodie' | 'tee';
export type AnimeOpts = {
  name?: string; style?: AnimeStyle; hair?: AnimeHair; hairColor?: string; eye?: string; skin?: string;
  outfit?: AnimeOutfit; cloth?: string; accent?: string; line?: string; blush?: boolean;
  /** 0..1 tips of the fringe: 0 = soft curves, 1 = sharp points */ sharp?: number;
  /** number of fringe strands */ strands?: number; seed?: number;
  /** any number below overrides the style's proportions (see STYLES) */ over?: Partial<Proportions>;
};
export type Proportions = {
  /** half width / height of the face */ W: number; H: number;
  /** jaw width as a share of W, half width of the chin */ jw: number; cw: number;
  /** eye: distance from the centre line, height below the head centre, half width, half height */ ex: number; ey: number; ew: number; eh: number;
  /** upper lash weight, brow weight, brow tilt (px the inner end drops) */ lash: number; brow: number; tilt: number;
  nose: boolean; flick: boolean; /** mouth width */ mw: number; /** outline weight */ lw: number;
  /** eye highlights */ hl: number; /** half width of the shoulders */ bw: number;
};
/** Genre conventions as numbers. Mix them: a new character should not sit exactly on one row. */
export const STYLES: Record<AnimeStyle, Proportions> = {
  shonen: { W: 150, H: 195, jw: 0.78, cw: 26, ex: 70, ey: 30, ew: 34, eh: 29, lash: 7, brow: 9, tilt: 12, nose: true, flick: false, mw: 32, lw: 3.5, hl: 1, bw: 300 },
  shoujo: { W: 146, H: 195, jw: 0.72, cw: 20, ex: 68, ey: 40, ew: 37, eh: 46, lash: 8, brow: 4, tilt: -3, nose: true, flick: true, mw: 22, lw: 2.5, hl: 3, bw: 262 },
  moe: { W: 158, H: 186, jw: 0.83, cw: 30, ex: 76, ey: 54, ew: 43, eh: 48, lash: 8, brow: 4, tilt: -5, nose: false, flick: true, mw: 18, lw: 2.5, hl: 2, bw: 254 },
  seinen: { W: 140, H: 206, jw: 0.8, cw: 30, ex: 64, ey: 18, ew: 33, eh: 18, lash: 5, brow: 7, tilt: 5, nose: true, flick: false, mw: 36, lw: 3, hl: 1, bw: 318 },
  chibi: { W: 196, H: 182, jw: 0.9, cw: 52, ex: 92, ey: 52, ew: 50, eh: 56, lash: 9, brow: 5, tilt: -4, nose: false, flick: false, mw: 22, lw: 4, hl: 2, bw: 168 },
  retro: { W: 150, H: 200, jw: 0.74, cw: 22, ex: 70, ey: 34, ew: 37, eh: 43, lash: 9, brow: 6, tilt: 3, nose: true, flick: true, mw: 26, lw: 3.5, hl: 1, bw: 288 },
};

const n = (v: number) => v.toFixed(1);
const P = (...v: (string | number)[]) => v.map((x) => (typeof x === 'number' ? n(x) : x)).join(' ');

/** An original anime-style bust as an RCSpec. */
export const animeSpec = (o: AnimeOpts = {}): RCSpec => {
  const style = o.style ?? 'shonen';
  const S = { ...STYLES[style], ...(o.over ?? {}) };
  const { W, H, jw, cw, ex, ew, eh, lw } = S;
  const hair = o.hair ?? (style === 'shonen' ? 'spiky' : style === 'seinen' ? 'short' : style === 'chibi' ? 'twin' : 'long');
  const hairC = o.hairColor ?? '#3B2E4A', eyeC = o.eye ?? '#3F8FB8', skin = o.skin ?? '#FBE3D2';
  const cloth = o.cloth ?? (o.outfit === 'sailor' ? '#FFFFFF' : '#39456B'), accent = o.accent ?? '#D9483B';
  const outfit = o.outfit ?? 'blazer';
  const line = o.line ?? mixHex(hairC, '#2A1A20', 0.6);
  const sharp = o.sharp ?? (style === 'shonen' || style === 'retro' ? 1 : style === 'seinen' ? 0.6 : 0.15);
  const seed = o.seed ?? 1;
  const cx = 500, cy = 400, ey = cy + S.ey;
  const skinSh = shade(skin, 0.24, '#C4606E'), hairSh = shade(hairC, 0.38, '#1E1630'), hairHi = tintUp(hairC, 0.42);
  const chinY = cy + H, sy = chinY + 72, nw = style === 'chibi' ? 26 : style === 'seinen' || style === 'shonen' ? 42 : 34;
  const parts: RCPart[] = [];
  const add = (p: RCPart) => parts.push(p);
  const rnd = (i: number) => random(`anime-${seed}-${i}`);

  // ---- hair behind the head
  const top = cy - H * 1.5, hw = W + 16;
  const cap = (down: number, flare = 0) => P('M', cx - hw, cy + 40, 'C', cx - hw - 20, top, cx + hw + 20, top, cx + hw, cy + 40, 'C', cx + hw + flare, cy + down * 0.6, cx + hw + flare, cy + down * 0.9, cx + hw * 0.72 + flare, cy + down, 'L', cx - hw * 0.72 - flare, cy + down, 'C', cx - hw - flare, cy + down * 0.9, cx - hw - flare, cy + down * 0.6, cx - hw, cy + 40, 'Z');
  const hairFill = `lin(${hairC},${hairSh},180)`;
  if (hair === 'spiky') {
    const k = 13; let d = '';
    for (let i = 0; i <= k; i++) {
      const a = Math.PI * (1.08 - (1.16 * i) / k), r = i % 2 ? hw * (1.5 + rnd(i) * 0.25) : hw * 1.02;
      d += `${i ? 'L' : 'M'} ${n(cx + Math.cos(a) * r)} ${n(cy - 30 - Math.sin(a) * r * 1.08)} `;
    }
    add({ id: 'hairBack', layer: 'back', fill: hairFill, stroke: line, sw: lw, d: d + P('L', cx + hw * 0.8, cy + H * 0.7, 'L', cx - hw * 0.8, cy + H * 0.7, 'Z') });
  } else {
    const down = hair === 'long' ? 520 : hair === 'bob' ? H * 1.02 : H * 0.66;
    add({ id: 'hairBack', layer: 'back', fill: hairFill, stroke: line, sw: lw, d: cap(down, hair === 'long' ? 34 : hair === 'bob' ? 16 : 0) });
  }
  if (hair === 'twin') for (const s of [-1, 1]) {
    add({ layer: 'back', depth: -0.5, fill: hairFill, stroke: line, sw: lw, d: P('M', cx + s * (hw - 6), cy - H * 0.5, 'C', cx + s * (hw + 150), cy - H * 0.55, cx + s * (hw + 190), cy + 220, cx + s * (hw + 96), cy + 470, 'C', cx + s * (hw + 96), cy + 300, cx + s * (hw + 60), cy + 120, cx + s * (hw - 10), cy - H * 0.1, 'Z') });
    add({ layer: 'back', depth: -0.45, fill: accent, stroke: line, sw: lw * 0.8, ellipse: [cx + s * (hw + 6), cy - H * 0.32, 20, 30] });
  }
  if (hair === 'ponytail') {
    add({ layer: 'back', depth: -1, fill: hairFill, stroke: line, sw: lw, d: P('M', cx + 70, cy - H * 1.02, 'C', cx + 250, cy - H * 1.25, cx + 330, cy - 40, cx + 230, cy + 300, 'C', cx + 250, cy + 100, cx + 220, cy - 60, cx + 90, cy - H * 0.8, 'Z') });
    add({ layer: 'back', depth: -0.95, fill: accent, stroke: line, sw: lw * 0.8, ellipse: [cx + 92, cy - H * 0.94, 18, 28] });
  }

  // ---- body
  const bw = S.bw;
  if (outfit === 'hoodie') add({ layer: 'body', fill: shade(cloth, 0.2), stroke: line, sw: lw, d: P('M', cx - nw - 70, sy + 30, 'C', cx - nw - 90, sy - 70, cx + nw + 90, sy - 70, cx + nw + 70, sy + 30, 'Z') });
  add({ id: 'torso', layer: 'body', fill: cloth, stroke: line, sw: lw, d: P('M', cx - bw, 1000, 'C', cx - bw + 4, 880, cx - bw * 0.86, sy + 96, cx - bw * 0.5, sy + 56, 'C', cx - bw * 0.3, sy + 38, cx - nw - 12, sy + 8, cx - nw, sy - 24, 'L', cx + nw, sy - 24, 'C', cx + nw + 12, sy + 8, cx + bw * 0.3, sy + 38, cx + bw * 0.5, sy + 56, 'C', cx + bw * 0.86, sy + 96, cx + bw - 4, 880, cx + bw, 1000, 'Z') });
  add({ layer: 'body', clip: 'torso', fill: shade(cloth, 0.3), d: P('M', cx + bw * 0.2, sy - 30, 'C', cx + bw * 0.5, sy + 80, cx + bw * 0.62, 900, cx + bw * 0.56, 1000, 'L', cx + bw + 10, 1000, 'L', cx + bw + 10, sy - 30, 'Z') });
  const vy = sy + (style === 'chibi' ? 70 : 150);
  if (outfit === 'blazer') {
    add({ layer: 'body', clip: 'torso', fill: '#FFFFFF', stroke: line, sw: lw * 0.8, d: P('M', cx - nw - 6, sy - 26, 'L', cx, vy, 'L', cx + nw + 6, sy - 26, 'Z') });
    add({ layer: 'body', clip: 'torso', fill: accent, stroke: line, sw: lw * 0.8, d: P('M', cx - 13, sy - 4, 'L', cx + 13, sy - 4, 'L', cx + 9, sy + 22, 'L', cx + 20, vy - 30, 'L', cx, vy - 4, 'L', cx - 20, vy - 30, 'L', cx - 9, sy + 22, 'Z') });
    for (const s of [-1, 1]) add({ layer: 'body', clip: 'torso', fill: tintUp(cloth, 0.12), stroke: line, sw: lw * 0.8, d: P('M', cx + s * (nw + 4), sy - 26, 'L', cx + s * (nw + 62), sy + 34, 'L', cx + s * 40, sy + 86, 'L', cx, vy, 'L', cx + s * (nw + 14), sy + 6, 'Z') });
  } else if (outfit === 'sailor') {
    const navy = o.accent ? shade(o.accent, 0.5, '#1B2A4A') : '#2B3A67';
    add({ layer: 'body', clip: 'torso', fill: navy, stroke: line, sw: lw * 0.8, d: P('M', cx - nw - 4, sy - 26, 'L', cx - bw * 0.52, sy + 60, 'L', cx - bw * 0.3, sy + 132, 'L', cx, vy, 'L', cx + bw * 0.3, sy + 132, 'L', cx + bw * 0.52, sy + 60, 'L', cx + nw + 4, sy - 26, 'L', cx, vy - 62, 'Z') });
    add({ layer: 'body', clip: 'torso', stroke: '#FFFFFF', sw: 3, d: P('M', cx - bw * 0.44, sy + 62, 'L', cx - bw * 0.27, sy + 116, 'L', cx, vy - 18, 'L', cx + bw * 0.27, sy + 116, 'L', cx + bw * 0.44, sy + 62) });
    add({ layer: 'body', clip: 'torso', fill: accent, stroke: line, sw: lw * 0.8, d: P('M', cx, vy - 14, 'L', cx - 34, vy + 60, 'L', cx - 6, vy + 44, 'L', cx, vy + 76, 'L', cx + 6, vy + 44, 'L', cx + 34, vy + 60, 'Z') });
  } else if (outfit === 'hoodie') {
    add({ layer: 'body', clip: 'torso', fill: shade(cloth, 0.34), d: P('M', cx - nw - 10, sy - 26, 'Q', cx, sy + 70, cx + nw + 10, sy - 26, 'Z') });
    for (const s of [-1, 1]) add({ layer: 'body', stroke: '#FFFFFF', sw: 5, d: P('M', cx + s * 22, sy + 30, 'L', cx + s * 26, sy + 130) });
  } else add({ layer: 'body', clip: 'torso', fill: skin, stroke: line, sw: lw * 0.8, d: P('M', cx - nw - 14, sy - 26, 'Q', cx, sy + 44, cx + nw + 14, sy - 26, 'Z') });

  // ---- neck, ears, face
  add({ id: 'neck', layer: 'neck', fill: skin, stroke: line, sw: lw * 0.8, d: P('M', cx - nw, cy + H * 0.7, 'L', cx - nw - 2, sy - 8, 'Q', cx, sy + 14, cx + nw + 2, sy - 8, 'L', cx + nw, cy + H * 0.7, 'Z') });
  add({ layer: 'neck', clip: 'neck', fill: skinSh, d: P('M', cx - nw - 6, cy + H * 0.7, 'L', cx + nw + 6, cy + H * 0.7, 'L', cx + nw + 6, chinY + 14, 'Q', cx + 6, chinY + 40, cx - nw - 6, chinY + 8, 'Z') });
  for (const s of [-1, 1]) add({ layer: 'head', depth: -0.25, fill: skin, stroke: line, sw: lw * 0.8, ellipse: [cx + s * (W - 2), cy + S.ey + 14, 20, 36] });
  add({ id: 'face', layer: 'head', fill: skin, stroke: line, sw: lw, d: P('M', cx - W, cy - 20, 'C', cx - W, cy + H * 0.45, cx - W * jw, cy + H * 0.8, cx - cw, cy + H * 0.97, 'Q', cx, cy + H * 1.035, cx + cw, cy + H * 0.97, 'C', cx + W * jw, cy + H * 0.8, cx + W, cy + H * 0.45, cx + W, cy - 20, 'C', cx + W, cy - H * 1.32, cx - W, cy - H * 1.32, cx - W, cy - 20, 'Z') });
  const fy = ey - eh - 16; // where the fringe ends
  add({ layer: 'head', clip: 'face', fill: skinSh, opacity: 0.85, d: P('M', cx - W - 20, cy - H * 1.2, 'L', cx + W + 20, cy - H * 1.2, 'L', cx + W + 20, fy + 6, 'Q', cx, fy + 30, cx - W - 20, fy + 6, 'Z') });
  if (o.blush ?? (style !== 'seinen' && style !== 'shonen')) for (const s of [-1, 1]) add({ layer: 'face', role: 'blush', fill: 'rgba(245,130,140,0.38)', blur: style === 'chibi' ? 0 : 8, ellipse: [cx + s * (ex + 6), ey + eh + 26, 38, 15] });

  // ---- eyes
  const irisD = shade(eyeC, 0.55, '#141028'), irisL = tintUp(eyeC, 0.5, '#E8FFFF');
  for (const s of [-1, 1] as const) {
    const side = s < 0 ? 'L' : 'R', ecx = cx + s * ex, X = (dx: number) => ecx + s * dx, id = 'eyeW' + side;
    add({ id, layer: 'face', role: `eye${side}`, fill: `lin(${mixHex('#FFFFFF', line, 0.16)},#FFFFFF,180)`, d: P('M', X(-ew), ey - eh * 0.15, 'C', X(-ew * 0.8), ey - eh * 1.05, X(ew * 0.7), ey - eh * 1.1, X(ew), ey - eh * 0.1, 'C', X(ew * 0.9), ey + eh * 0.85, X(-ew * 0.6), ey + eh, X(-ew), ey + eh * 0.35, 'Z') });
    const ir = ew * 0.7, iry = Math.max(ir, eh * 0.96);
    add({ layer: 'face', role: `pupil${side}`, clip: id, fill: `lin(${irisD},${eyeC},180)`, stroke: irisD, sw: 2, ellipse: [ecx, ey + eh * 0.04, ir, iry] });
    add({ layer: 'face', role: `pupil${side}`, clip: id, fill: irisL, opacity: 0.75, ellipse: [ecx, ey + iry * 0.56, ir * 0.72, iry * 0.36] });
    add({ layer: 'face', role: `pupil${side}`, clip: id, fill: shade(irisD, 0.5, '#000000'), ellipse: [ecx, ey + eh * 0.06, ir * 0.4, iry * 0.44] });
    const hl: [number, number, number, number][] = [[-0.38, -0.42, 0.32, 0.34], [0.4, 0.42, 0.16, 0.18], [-0.1, 0.62, 0.1, 0.1]];
    if (style === 'retro') hl[0] = [-0.3, -0.36, 0.44, 0.4];
    hl.slice(0, S.hl).forEach(([hx, hy, hrx, hry]) => add({ layer: 'face', role: `pupil${side}`, clip: id, fill: '#FFFFFF', ellipse: [ecx + hx * ir, ey + hy * iry, hrx * ir, hry * iry] }));
    add({ layer: 'face', role: `lash${side}`, stroke: line, sw: S.lash, d: P('M', X(-ew - 2), ey - eh * 0.2, 'C', X(-ew * 0.8), ey - eh * 1.12, X(ew * 0.7), ey - eh * 1.18, X(ew + 5), ey - eh * 0.05) + (S.flick ? P(' L', X(ew + 17), ey - eh * 0.34) : '') });
    add({ layer: 'face', role: `eye${side}`, stroke: line, sw: Math.max(1.5, lw * 0.6), opacity: 0.8, d: P('M', X(-ew * 0.4), ey + eh, 'Q', X(ew * 0.4), ey + eh * 1.06, X(ew * 0.96), ey + eh * 0.5) });
    const by = ey - eh - 22 - (style === 'chibi' || style === 'moe' ? 10 : 0);
    add({ layer: 'face', role: `brow${side}`, stroke: mixHex(hairC, line, 0.5), sw: S.brow, d: P('M', X(-ew * 0.9), by + S.tilt, 'Q', X(0), by - 6, X(ew), by - S.tilt * 0.4 + 2) });
  }

  // ---- nose, mouths
  const my = cy + H * 0.7, mw = S.mw;
  if (S.nose) add({ layer: 'face', depth: 0.12, stroke: mixHex(skinSh, line, 0.35), sw: lw * 0.8, d: P('M', cx + 3, my - H * 0.2, 'L', cx + 10, my - H * 0.13, 'L', cx + 2, my - H * 0.115) });
  else add({ layer: 'face', depth: 0.1, fill: mixHex(skinSh, line, 0.25), ellipse: [cx + 2, my - H * 0.13, 3, 2.4] });
  const lip = mixHex(line, '#A2434D', 0.45), M = (expr: string, d: string, fill?: string) => add({ layer: 'face', role: 'mouth', expr, d, fill, stroke: lip, sw: lw * 0.9 });
  M('neutral', P('M', cx - mw / 2, my, 'Q', cx, my + 5, cx + mw / 2, my));
  M('smile', P('M', cx - mw * 0.7, my - 4, 'Q', cx, my + mw * 0.5, cx + mw * 0.7, my - 4));
  M('frown', P('M', cx - mw * 0.6, my + 6, 'Q', cx, my - mw * 0.3, cx + mw * 0.6, my + 6));
  M('cat', P('M', cx - mw * 0.7, my - 2, 'Q', cx - mw * 0.35, my + 12, cx, my - 2, 'Q', cx + mw * 0.35, my + 12, cx + mw * 0.7, my - 2));
  M('open', P('M', cx - mw * 0.6, my - 6, 'L', cx + mw * 0.6, my - 6, 'Q', cx + mw * 0.5, my + mw * 0.85, cx, my + mw * 0.9, 'Q', cx - mw * 0.5, my + mw * 0.85, cx - mw * 0.6, my - 6, 'Z'), '#8E3440');
  M('shout', P('M', cx - mw, my - 12, 'L', cx + mw, my - 12, 'Q', cx + mw * 0.9, my + mw * 1.5, cx, my + mw * 1.6, 'Q', cx - mw * 0.9, my + mw * 1.5, cx - mw, my - 12, 'Z'), '#8E3440');

  // ---- fringe and locks in front of the face
  const k = o.strands ?? (style === 'chibi' ? 5 : 7), x0 = cx + hw - 2, x1 = cx - hw + 2;
  let fr = P('M', cx - hw, cy + 26, 'C', cx - hw - 22, top, cx + hw + 22, top, cx + hw, cy + 26);
  for (let i = 0; i <= k; i++) {
    const t = i / k, tx = x0 + (x1 - x0) * t, edge = Math.abs(t - 0.5) * 2;
    const ty = fy + (rnd(i) - 0.5) * 26 + edge ** 3 * (ey + eh - fy), nx = tx + (x0 - x1) / k / 2, ny = fy - 62 - rnd(i + 40) * 26;
    if (i > 0) fr += sharp > 0.5 ? P(' L', nx, ny) : P(' Q', nx + 10, ny - 4, nx, ny);
    fr += sharp > 0.5 ? P(' L', tx, ty) : P(' Q', tx + 14 * (1 - sharp), ty - 30, tx, ty);
  }
  if (hair !== 'short' && hair !== 'spiky') for (const s of [-1, 1]) add({ layer: 'front', depth: 0.02, fill: hairC, stroke: line, sw: lw, d: P('M', cx + s * (hw - 10), cy - H * 0.45, 'C', cx + s * (hw + 20), cy + 60, cx + s * (hw + 14), cy + H * 0.62, cx + s * (W - 6), cy + H * (hair === 'bob' ? 0.8 : 0.98), 'C', cx + s * (W - 12), cy + H * 0.5, cx + s * (W - 30), cy + 40, cx + s * (hw - 10), cy - H * 0.45, 'Z') });
  add({ id: 'fringe', layer: 'front', fill: hairC, stroke: line, sw: lw, d: fr + ' Z' });
  add({ layer: 'front', clip: 'fringe', fill: hairSh, opacity: 0.55, d: P('M', cx - hw - 30, fy - 40, 'Q', cx, fy - 70, cx + hw + 30, fy - 40, 'L', cx + hw + 30, ey + eh + 40, 'L', cx - hw - 30, ey + eh + 40, 'Z') });
  add({ layer: 'front', clip: 'fringe', stroke: hairHi, sw: style === 'retro' ? 16 : 10, opacity: 0.85, d: P('M', cx - W * 0.78, cy - H * 0.62, 'Q', cx - W * 0.2, cy - H * 0.86, cx + W * 0.5, cy - H * 0.7) });

  return { name: o.name ?? `anime-${style}`, credits: 'original character generated by lib/anime animeSpec', head: { cx, cy, rx: W + 8, ry: H + 6, rz: W * 0.95, neck: [cx, chinY + 40] }, parts };
};

// ---------------------------------------------------------------- full body

export type AnimeFigureSpec = { spec: RCSpec; opts: AnimeOpts; look: SlimLook; headScale: number; /** body size next to the head: 1 = about 5 heads tall, 0.6 = chibi */ bodyScale: number };
/**
 * A whole anime character: the animeSpec head on the posable body of lib/slim (every FlatPose works: walk, run,
 * sit, jump, wave, turn front → side → back). `skirt` and `shorts` change the legs; `bottom` is trousers or socks.
 *   const hana = animeFigure({ style: 'shoujo', hair: 'long', outfit: 'sailor', skirt: '#2B3A67' });
 *   <AnimeFigure fig={hana} x={540} y={1500} scale={2} pose={flatWalk(f / 24)} expr="happy" />
 */
export const animeFigure = (o: AnimeOpts & { bottom?: string; shoe?: string; skirt?: string | boolean; shorts?: boolean; sleeves?: 'long' | 'short'; build?: number; headScale?: number; bodyScale?: number } = {}): AnimeFigureSpec => {
  const style = o.style ?? 'shonen', outfit = o.outfit ?? 'blazer';
  const cloth = o.cloth ?? (outfit === 'sailor' ? '#FFFFFF' : '#39456B');
  const skirt = o.skirt === true ? (outfit === 'sailor' ? '#2B3A67' : shade(cloth, 0.25)) : o.skirt || undefined;
  return {
    spec: animeSpec(o), opts: o,
    headScale: o.headScale ?? { shonen: 1.22, shoujo: 1.3, moe: 1.42, seinen: 1.06, chibi: 1.9, retro: 1.24 }[style],
    bodyScale: o.bodyScale ?? (style === 'chibi' ? 0.6 : 1),
    look: {
      skin: o.skin ?? '#FBE3D2', hair: o.hairColor ?? '#3B2E4A', hairStyle: 'buzz', top: cloth, bottom: o.bottom ?? (skirt ? '#FFFFFF' : '#2C3350'),
      shoe: o.shoe ?? '#5A3A2E', sole: '#2A1E1A', sleeves: o.sleeves ?? (outfit === 'tee' ? 'short' : 'long'), shorts: o.shorts, skirt,
      build: o.build ?? (style === 'chibi' ? 1.15 : style === 'seinen' || style === 'shonen' ? 1 : 0.9),
      neckline: outfit === 'sailor' ? 'sailor' : outfit === 'blazer' ? 'blazer' : outfit === 'hoodie' ? 'hood' : undefined, accent: o.accent,
    },
  };
};

const EXPR: Record<FlatExpr, { expr: string; brow?: number; blink?: number }> = {
  neutral: { expr: 'neutral' }, happy: { expr: 'smile', brow: 0.4 }, laugh: { expr: 'open', brow: 0.6, blink: 1 }, shocked: { expr: 'shout', brow: 1 },
  worried: { expr: 'frown', brow: 0.8 }, angry: { expr: 'frown', brow: -1 }, smug: { expr: 'cat', brow: -0.3, blink: 0.35 }, sad: { expr: 'frown', brow: 0.9, blink: 0.3 },
  wink: { expr: 'smile', brow: 0.3 }, sleepy: { expr: 'neutral', blink: 0.7 },
};

type HeadPose = { /** degrees: 0 front, 90 facing screen-right in profile, 180 back; negative = the other way */ yaw: number; blink?: number; talk?: number; expr?: string; brow?: number; gaze?: [number, number] };

/**
 * The head on its own, from any side, in the spec's 1000-grid space (chin at head.cy + head.ry - 6).
 * A 2.5D drawing cannot be turned to a profile (it becomes a line), so the head is three drawings, like key angles
 * on a model sheet: the turning front design (to about 42°), a drawn profile (42-122°) and the back (beyond).
 * `layer`: 'back' = only what belongs behind the body (hair hanging down the back in front views), 'front' = the rest.
 */
export const AnimeHead: React.FC<HeadPose & { spec: RCSpec; opts: AnimeOpts; layer?: 'back' | 'front' | 'all'; uid?: string }> = ({ spec, opts, layer = 'all', uid = 'ah', yaw, blink = 0, talk = 0, expr = 'neutral', brow = 0, gaze }) => {
  const y = ((((yaw + 180) % 360) + 360) % 360) - 180, ab = Math.abs(y), sgn = y < 0 ? -1 : 1;
  const parts = spec.parts.filter((p) => p.layer !== 'body' && p.layer !== 'neck' && p.on !== 'body');
  const hairBack = parts.filter((p) => p.layer === 'back'), rest = parts.filter((p) => p.layer !== 'back');
  if (ab > 42 && ab <= 122) { // profile
    if (layer === 'back') return null;
    return <g transform={sgn < 0 ? `translate(${2 * spec.head.cx} 0) scale(-1 1)` : undefined}><AnimeProfile opts={opts} uid={uid} blink={blink} talk={talk} expr={expr} brow={brow} /></g>;
  }
  if (ab > 122) { // from behind: the back hair covers the head; turned a little, the far cheek shows
    if (layer === 'back') return null;
    const a = (sgn * Math.max(128, ab) * Math.PI) / 180;
    const list = [...rest.filter((p) => p.layer === 'head' && !p.clip), ...hairBack.map((p) => ({ ...p, layer: 'acc' as const, depth: 0.2 }))];
    return <RefCharacter uid={uid} spec={{ ...spec, parts: list }} pose={{ yaw: a, bodyYaw: 0 }} />;
  }
  const list = layer === 'back' ? hairBack : layer === 'front' ? rest : parts;
  return <RefCharacter uid={uid} spec={{ ...spec, parts: list }} pose={{ yaw: (y * Math.PI) / 180, bodyYaw: 0, blink, talk, expr, brow, gaze }} />;
};

/** Side view of the same design, facing screen-right. Drawn, not projected: nose, one eye, the hair seen from the side. */
export const AnimeProfile: React.FC<{ opts: AnimeOpts; uid?: string; blink?: number; talk?: number; expr?: string; brow?: number }> = ({ opts: o, uid = 'ap', blink = 0, talk = 0, expr = 'neutral', brow = 0 }) => {
  const style = o.style ?? 'shonen', S = { ...STYLES[style], ...(o.over ?? {}) }, { W, H, ew, eh, lw } = S;
  const hair = o.hair ?? (style === 'shonen' ? 'spiky' : style === 'seinen' ? 'short' : style === 'chibi' ? 'twin' : 'long');
  const hairC = o.hairColor ?? '#3B2E4A', eyeC = o.eye ?? '#3F8FB8', skin = o.skin ?? '#FBE3D2', accent = o.accent ?? '#D9483B';
  const line = o.line ?? mixHex(hairC, '#2A1A20', 0.6), skinSh = shade(skin, 0.24, '#C4606E'), hairSh = shade(hairC, 0.38, '#1E1630'), hairHi = tintUp(hairC, 0.42);
  const cx = 500, cy = 400, ey = cy + S.ey, my = cy + H * 0.7, fy = ey - eh - 16;
  const X = (k: number) => cx + W * k, Y = (k: number) => cy + H * k;
  const ny = ey + eh + 22; // nose tip height
  const sharpNose = S.nose ? 1 : 0.55; // small-nose styles keep a softer bump
  const face = P('M', X(-0.22), Y(0.62), 'Q', X(0.16), Y(1.0), X(0.46), Y(0.985), 'Q', X(0.6), Y(0.97), X(0.63), my + 22, 'L', X(0.66), my + 4, 'L', X(0.64), my - 8, 'L', X(0.69), ny + 16,
    'L', X(0.76 + 0.16 * sharpNose), ny, 'Q', X(0.76), ey + eh * 0.3, X(0.75), ey - eh * 0.7, 'C', X(0.84), Y(-0.45), X(0.74), Y(-1.0), X(0.02), Y(-1.03),
    'C', X(-1.02), Y(-1.03), X(-1.12), Y(0.12), X(-0.7), Y(0.44), 'Q', X(-0.42), Y(0.64), X(-0.22), Y(0.62), 'Z');
  // eye: narrower than from the front, tilted toward the nose
  const ex = X(0.44), hw = ew * 0.62, EX = (k: number) => ex + hw * k, open = Math.max(0.06, 1 - blink);
  const white = P('M', EX(-1), ey - eh * 0.25, 'C', EX(-0.7), ey - eh * 1.05, EX(0.6), ey - eh * 1.02, EX(1), ey - eh * 0.3, 'L', EX(0.92), ey + eh * 0.55, 'C', EX(0.5), ey + eh, EX(-0.6), ey + eh * 0.95, EX(-1), ey + eh * 0.3, 'Z');
  const ir = hw * 0.62, iry = Math.max(ir, eh * 0.96), irisD = shade(eyeC, 0.55, '#141028'), irisL = tintUp(eyeC, 0.5, '#E8FFFF');
  const by = ey - eh - 22 - (style === 'chibi' || style === 'moe' ? 10 : 0) - brow * 14;
  const lip = mixHex(line, '#A2434D', 0.45), mouth = talk > 0.5 ? 'open' : expr, mw = S.mw;
  const mx = X(0.645);
  // hair: one closed shape from the fringe tip over the crown, down the back, and forward again under the ear
  const down = hair === 'long' ? P('C', X(-1.34), cy + 280, X(-1.26), cy + 470, X(-0.96), cy + 520, 'L', X(-0.42), cy + 500, 'C', X(-0.3), cy + 360, X(-0.34), Y(0.9), X(-0.3), ey + eh + 70)
    : hair === 'bob' ? P('L', X(-1.2), Y(0.92), 'Q', X(-0.78), Y(1.1), X(-0.3), Y(0.93), 'L', X(-0.28), ey + eh + 70)
    : P('C', X(-1.1), Y(0.5), X(-0.86), Y(0.64), X(-0.52), Y(0.6), 'L', X(-0.4), ey + eh + 46);
  const lock = hair === 'short' || hair === 'spiky' ? P('L', X(-0.2), ey + eh + 34, 'L', X(-0.06), ey - eh * 0.5) : P('L', X(-0.04), Y(hair === 'bob' ? 0.78 : 0.96), 'L', X(0.1), ey - eh * 0.5);
  const tip = (k: number, dy: number) => [X(k), fy + dy] as const;
  const soft = (o.sharp ?? (style === 'shonen' || style === 'retro' ? 1 : style === 'seinen' ? 0.6 : 0.15)) <= 0.5;
  const zig = [tip(0.2, eh * 0.9), tip(0.3, -44), tip(0.46, 20), tip(0.55, -50)].map(([px, py], i) => (soft && i % 2 === 0 ? P('Q', px + 16, py - 34, px, py) : P('L', px, py))).join(' ');
  const cap = P('M', X(0.8), fy - 4, 'C', X(1.06), Y(-1.42), X(-1.42), Y(-1.42), X(-1.16), cy + 20) + ' ' + down + ' ' + lock + ' ' + zig + ' Z';
  const spikes = hair === 'spiky' ? Array.from({ length: 8 }, (_, i) => {
    const a0 = Math.PI * (0.06 + i * 0.125), a1 = a0 + Math.PI * 0.15, am = (a0 + a1) / 2 + 0.14, r = W * 0.92, R = W * (1.55 + random(`aps-${o.seed ?? 1}-${i}`) * 0.3);
    return P('M', cx - 14 + Math.cos(a0) * r, cy - 40 - Math.sin(a0) * r, 'L', cx - 14 + Math.cos(am) * R, cy - 40 - Math.sin(am) * R, 'L', cx - 14 + Math.cos(a1) * r, cy - 40 - Math.sin(a1) * r, 'Z');
  }).join(' ') : '';
  const tail = hair === 'twin' ? P('M', X(-0.5), Y(-0.5), 'C', X(-1.5), Y(-0.62), X(-1.9), cy + 200, X(-1.2), cy + 470, 'C', X(-1.3), cy + 280, X(-1.05), cy + 110, X(-0.46), Y(-0.1), 'Z')
    : hair === 'ponytail' ? P('M', X(-0.9), Y(-0.86), 'C', X(-2.0), Y(-1.0), X(-2.3), cy + 80, X(-1.5), cy + 330, 'C', X(-1.7), cy + 120, X(-1.5), Y(-0.3), X(-1.0), Y(-0.5), 'Z') : '';
  const tie: [number, number] | null = hair === 'twin' ? [X(-0.5), Y(-0.32)] : hair === 'ponytail' ? [X(-0.98), Y(-0.7)] : null;
  const showEar = hair === 'short' || hair === 'spiky';
  const ear = <ellipse cx={X(-0.14)} cy={ey + 16} rx={20} ry={36} fill={skin} stroke={line} strokeWidth={lw * 0.8} />;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <clipPath id={`${uid}-pf`}><path d={face} /></clipPath><clipPath id={`${uid}-pe`}><path d={white} /></clipPath><clipPath id={`${uid}-ph`}><path d={cap} /></clipPath>
        <linearGradient id={`${uid}-pg`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={hairC} /><stop offset="1" stopColor={hairSh} /></linearGradient>
        <linearGradient id={`${uid}-pi`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={irisD} /><stop offset="1" stopColor={eyeC} /></linearGradient>
      </defs>
      {spikes ? <path d={spikes} fill={`url(#${uid}-pg)`} stroke={line} strokeWidth={lw} /> : null}
      {tail ? <path d={tail} fill={`url(#${uid}-pg)`} stroke={line} strokeWidth={lw} /> : null}
      <path d={face} fill={skin} stroke={line} strokeWidth={lw} />
      <g clipPath={`url(#${uid}-pf)`}>
        <path d={P('M', X(-1.2), Y(-1.2), 'L', X(1), Y(-1.2), 'L', X(1), fy + 8, 'Q', X(0.3), fy + 30, X(-1.2), fy + 20, 'Z')} fill={skinSh} opacity={0.85} />
        <path d={P('M', X(-0.5), Y(0.4), 'Q', X(0.1), Y(0.86), X(0.5), Y(0.9), 'L', X(0.5), Y(1.1), 'L', X(-0.8), Y(1.1), 'Z')} fill={skinSh} opacity={0.5} />
        {(o.blush ?? (style !== 'seinen' && style !== 'shonen')) ? <ellipse cx={X(0.3)} cy={ey + eh + 26} rx={34} ry={14} fill="rgba(245,130,140,0.38)" style={{ filter: style === 'chibi' ? undefined : 'blur(8px)' }} /> : null}
      </g>
      {!showEar ? ear : null}
      <g transform={`translate(0 ${ey}) scale(1 ${open}) translate(0 ${-ey})`}>
        <path d={white} fill="#fff" />
        <g clipPath={`url(#${uid}-pe)`}>
          <ellipse cx={ex + hw * 0.22} cy={ey + eh * 0.04} rx={ir} ry={iry} fill={`url(#${uid}-pi)`} stroke={irisD} strokeWidth={2} />
          <ellipse cx={ex + hw * 0.22} cy={ey + iry * 0.56} rx={ir * 0.72} ry={iry * 0.36} fill={irisL} opacity={0.75} />
          <ellipse cx={ex + hw * 0.26} cy={ey + eh * 0.06} rx={ir * 0.4} ry={iry * 0.44} fill={shade(irisD, 0.5, '#000000')} />
          <ellipse cx={ex + hw * 0.22 - ir * 0.36} cy={ey - iry * 0.42} rx={ir * 0.34} ry={iry * 0.34} fill="#fff" />
          {S.hl > 1 ? <ellipse cx={ex + hw * 0.22 + ir * 0.4} cy={ey + iry * 0.42} rx={ir * 0.18} ry={iry * 0.18} fill="#fff" /> : null}
        </g>
        <path d={P('M', EX(-0.4), ey + eh, 'Q', EX(0.3), ey + eh * 1.05, EX(0.92), ey + eh * 0.55)} fill="none" stroke={line} strokeWidth={Math.max(1.5, lw * 0.6)} opacity={0.8} />
      </g>
      <path transform={`translate(0 ${blink * eh * 0.9})`} d={P('M', EX(-1.25), ey - eh * (S.flick ? 0.55 : 0.2), 'L', EX(-1), ey - eh * 0.25, 'C', EX(-0.7), ey - eh * 1.12, EX(0.6), ey - eh * 1.1, EX(1.04), ey - eh * 0.25)} fill="none" stroke={line} strokeWidth={S.lash} />
      <path d={P('M', EX(-1), by + 2 - S.tilt * 0.4, 'Q', EX(0), by - 6, EX(1.1), by + S.tilt)} fill="none" stroke={mixHex(hairC, line, 0.5)} strokeWidth={S.brow} />
      {mouth === 'open' || mouth === 'shout'
        ? <path d={P('M', mx + 4, my - (mouth === 'shout' ? 16 : 8), 'L', mx - mw * (mouth === 'shout' ? 1.1 : 0.7), my + 2, 'Q', mx - mw * 0.4, my + mw * (mouth === 'shout' ? 1.2 : 0.7), mx + 2, my + mw * (mouth === 'shout' ? 1.0 : 0.6), 'Z')} fill="#8E3440" stroke={lip} strokeWidth={lw * 0.9} />
        : <path d={P('M', mx + 2, my, 'Q', mx - mw * 0.35, my + (mouth === 'smile' || mouth === 'cat' ? 4 : mouth === 'frown' ? 2 : 0), mx - mw * 0.75, my + (mouth === 'smile' || mouth === 'cat' ? -9 : mouth === 'frown' ? 10 : 1))} fill="none" stroke={lip} strokeWidth={lw * 0.9} />}
      <path d={cap} fill={`url(#${uid}-pg)`} stroke={line} strokeWidth={lw} />
      <g clipPath={`url(#${uid}-ph)`}>
        <path d={P('M', X(0.5), Y(-0.72), 'Q', X(-0.1), Y(-0.98), X(-0.8), Y(-0.66))} fill="none" stroke={hairHi} strokeWidth={style === 'retro' ? 16 : 10} opacity={0.85} />
      </g>
      {showEar ? ear : null}
      {tie ? <ellipse cx={tie[0]} cy={tie[1]} rx={20} ry={30} fill={accent} stroke={line} strokeWidth={lw * 0.8} /> : null}
    </g>
  );
};

export const AnimeFigure: React.FC<{
  fig: AnimeFigureSpec; x: number; y: number; scale?: number; dir?: 1 | -1; pose?: FlatPose; expr?: FlatExpr;
  /** anime mouth shape by name (neutral, smile, frown, cat, open, shout); overrides the one `expr` picks */ mouthShape?: string;
  blink?: number; mouth?: number; gaze?: [number, number]; handL?: SlimHand; handR?: SlimHand; shadow?: boolean; uid?: string;
}> = ({ fig, x, y, scale = 1, dir = 1, pose = FLAT_REST, expr = 'neutral', mouthShape, blink = 0, mouth = 0, gaze, handL, handR, shadow, uid = 'af' }) => {
  const H = fig.spec.head, k = ((62 / (2 * (H.ry - 6))) * fig.headScale) / fig.bodyScale, chin = H.cy + H.ry - 6;
  const E = EXPR[expr];
  const slot = (layer: 'back' | 'front') => (h: { yaw: number; blink: number; mouth: number }) => (
    <g transform={`translate(0 31) scale(${k}) translate(${-H.cx} ${-chin})`}>
      <AnimeHead uid={`${uid}${layer[0]}`} spec={fig.spec} opts={fig.opts} layer={layer} yaw={h.yaw} blink={Math.max(h.blink, E.blink ?? 0)} talk={h.mouth} expr={mouthShape ?? E.expr} brow={E.brow ?? 0} gaze={gaze} />
    </g>
  );
  return <SlimCharacter x={x} y={y} scale={scale * fig.bodyScale} dir={dir} look={fig.look} pose={pose} expr={expr} blink={blink} mouth={mouth} handL={handL} handR={handR} shadow={shadow} headBack={slot('back')} head={slot('front')} />;
};

// ---------------------------------------------------------------- screen language

/** Speed / focus lines. kind 'focus': rays toward (cx, cy) with a clear centre; 'side': streaks for a run or dash. Redraws every `hold` frames. */
export const SpeedLines: React.FC<{ width: number; height: number; frame: number; kind?: 'focus' | 'side'; cx?: number; cy?: number; clear?: number; n?: number; color?: string; opacity?: number; hold?: number; angle?: number }> = ({
  width: w, height: h, frame, kind = 'focus', cx = w / 2, cy = h / 2, clear = 0.32, n = 70, color = '#111', opacity = 0.9, hold = 2, angle = 0,
}) => {
  const k = Math.floor(frame / hold), R = Math.hypot(w, h);
  if (kind === 'side') return (
    <g opacity={opacity} transform={`rotate(${angle} ${w / 2} ${h / 2})`}>{Array.from({ length: n }, (_, i) => {
      const y = random(`sl${k}-${i}`) * h, len = (0.25 + random(`sll${k}-${i}`) * 0.7) * w, x = random(`slx${k}-${i}`) * (w + len) - len, t = 1 + random(`slt${k}-${i}`) * 5;
      return <path key={i} d={`M ${x} ${y} L ${x + len} ${y - t / 2} L ${x + len} ${y + t / 2} Z`} fill={color} />;
    })}</g>
  );
  return (
    <g opacity={opacity}>{Array.from({ length: n }, (_, i) => {
      const a = ((i + random(`fa${k}-${i}`)) / n) * Math.PI * 2, r0 = Math.min(w, h) * clear * (0.85 + random(`fr${k}-${i}`) * 0.7), wd = 0.004 + random(`fw${k}-${i}`) * 0.018;
      const p = (ang: number, r: number) => `${n2(cx + Math.cos(ang) * r)} ${n2(cy + Math.sin(ang) * r)}`;
      return <path key={i} d={`M ${p(a, r0)} L ${p(a - wd, R)} L ${p(a + wd, R)} Z`} fill={color} />;
    })}</g>
  );
};
const n2 = (v: number) => v.toFixed(1);

/** Impact frame: t 0..1 over 4-8 frames. A white flash, then an inverted high-contrast hold, then back. Wrap the shot (HTML). */
export const ImpactFrame: React.FC<{ t: number; children: React.ReactNode }> = ({ t, children }) => {
  const on = t > 0 && t < 1;
  const flash = interpolate(t, [0, 0.18, 0.3], [1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const inv = on && t > 0.18 && t < 0.75;
  return (
    <div style={{ position: 'absolute', inset: 0, filter: inv ? 'invert(1) grayscale(1) contrast(2.2)' : undefined, transform: on ? `scale(${1 + 0.06 * (1 - t)})` : undefined }}>
      {children}
      {on && flash > 0 ? <div style={{ position: 'absolute', inset: 0, background: '#fff', opacity: flash }} /> : null}
    </div>
  );
};

/** Painted anime sky: vertical gradient with piled summer clouds that drift. time: 'day' | 'sunset' | 'night' | 'dawn'. */
export const AnimeSky: React.FC<{ width: number; height: number; frame: number; time?: 'day' | 'sunset' | 'night' | 'dawn'; clouds?: number; seed?: number; horizon?: number }> = ({ width: w, height: h, frame, time = 'day', clouds = 5, seed = 2, horizon = 0.75 }) => {
  const C = { day: ['#2F7FD8', '#8CC8F5', '#E6F6FF', '#FFFFFF', '#C9DDF2'], sunset: ['#3B3F8F', '#F08A5D', '#FFD9A0', '#FFE9D2', '#E79A8C'], night: ['#0B1030', '#27346B', '#5A6FA8', '#B9C4E8', '#5B6A9C'], dawn: ['#7F8FD6', '#F7B7C4', '#FFE7C7', '#FFF6EC', '#E9B7C6'] }[time];
  const id = `sky${seed}${time}`;
  return (
    <g>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C[0]} /><stop offset={horizon * 0.8} stopColor={C[1]} /><stop offset={horizon} stopColor={C[2]} /></linearGradient></defs>
      <rect width={w} height={h} fill={`url(#${id})`} />
      {time === 'night' ? Array.from({ length: 90 }, (_, i) => <circle key={i} cx={random(`st${seed}-${i}`) * w} cy={random(`sy${seed}-${i}`) * h * horizon} r={0.8 + random(`sr${seed}-${i}`) * 1.8} fill="#fff" opacity={0.35 + 0.6 * Math.abs(Math.sin(frame / 20 + i))} />) : null}
      {Array.from({ length: clouds }, (_, i) => {
        const base = h * horizon * (0.45 + random(`cy${seed}-${i}`) * 0.5), s = (0.5 + random(`cs${seed}-${i}`) * 0.9) * w * 0.22;
        const x = ((random(`cx${seed}-${i}`) * (w + s * 2) + frame * (0.15 + 0.25 * random(`cv${seed}-${i}`))) % (w + s * 2)) - s;
        const puffs = Array.from({ length: 7 }, (_, j) => { const u = j / 6 - 0.5; return { x: x + u * s * 1.5, y: base - (1 - (u * 2) ** 2) * s * (0.5 + random(`cp${seed}-${i}-${j}`) * 0.5), r: s * (0.22 + random(`cr${seed}-${i}-${j}`) * 0.2) }; });
        return (
          <g key={i}>
            {puffs.map((p, j) => <circle key={`s${j}`} cx={p.x + s * 0.04} cy={p.y + s * 0.1} r={p.r} fill={C[4]} />)}
            <rect x={x - s * 0.95} y={base - s * 0.12} width={s * 1.9} height={s * 0.34} rx={s * 0.17} fill={C[4]} />
            {puffs.map((p, j) => <circle key={`l${j}`} cx={p.x} cy={p.y} r={p.r * 0.94} fill={C[3]} />)}
          </g>
        );
      })}
    </g>
  );
};

/** Falling petals or leaves (sakura by default), looping, with sway and spin. */
export const Petals: React.FC<{ width: number; height: number; frame: number; n?: number; color?: string; seed?: number; speed?: number; size?: number }> = ({ width: w, height: h, frame, n = 40, color = '#FFC2D4', seed = 4, speed = 1, size = 1 }) => (
  <g>{Array.from({ length: n }, (_, i) => {
    const r = (k: string) => random(`pt${seed}-${k}-${i}`), v = (1.4 + r('v') * 2.2) * speed, s = (8 + r('s') * 12) * size;
    const y = ((r('y') * (h + 80) + frame * v) % (h + 80)) - 40, x = ((r('x') * w + frame * v * 0.55 + Math.sin(frame / 22 + i) * 34) % (w + 60)) - 30;
    return <path key={i} transform={`translate(${n2(x)} ${n2(y)}) rotate(${n2(frame * (2 + r('w') * 5) + i * 40)}) scale(${n2(s / 10)} ${n2((s / 10) * (0.45 + 0.55 * Math.abs(Math.cos(frame / 9 + i))))})`} d="M 0 -10 C 7 -8 9 2 0 10 C -9 2 -7 -8 0 -10 Z" fill={color} opacity={0.6 + r('o') * 0.4} />;
  })}</g>
);

/** Four-point glint (blade, eye, jewellery): t 0..1 grows, turns and fades. */
export const Glint: React.FC<{ x: number; y: number; t: number; size?: number; color?: string }> = ({ x, y, t, size = 60, color = '#FFFFFF' }) => {
  if (t <= 0 || t >= 1) return null;
  const s = Math.sin(t * Math.PI) * size;
  return <path transform={`translate(${x} ${y}) rotate(${t * 60})`} d={`M 0 ${-s} Q 0 0 ${s * 0.7} 0 Q 0 0 0 ${s} Q 0 0 ${-s * 0.7} 0 Q 0 0 0 ${-s} Z`} fill={color} opacity={Math.min(1, 2 - t * 2)} />;
};

/** Manga emotion marks next to a head. t 0..1 pops in; hold it at 1 for as long as the feeling lasts. */
export const Emote: React.FC<{ kind: 'sweat' | 'vein' | 'shock' | 'heart' | 'question' | 'gloom' | 'sparkle' | 'sleep'; x: number; y: number; t: number; frame?: number; size?: number }> = ({ kind, x, y, t, frame = 0, size = 1 }) => {
  if (t <= 0) return null;
  const pop = interpolate(t, [0, 0.6, 1], [0, 1.25, 1], { extrapolateRight: 'clamp' });
  const g = (c: React.ReactNode, dy = 0, rot = 0) => <g transform={`translate(${x} ${y + dy}) rotate(${rot}) scale(${pop * size})`}>{c}</g>;
  switch (kind) {
    case 'sweat': return g(<path d="M 0 -26 C 14 -4 16 8 0 16 C -16 8 -14 -4 0 -26 Z" fill="#BFE6FF" stroke="#4A90C8" strokeWidth={3} />, Math.min(26, t * 26));
    case 'vein': return g(<g stroke="#D9342B" strokeWidth={6} fill="none" strokeLinecap="round"><path d="M -18 -6 Q -6 -6 -6 -18" /><path d="M 18 -6 Q 6 -6 6 -18" /><path d="M -18 6 Q -6 6 -6 18" /><path d="M 18 6 Q 6 6 6 18" /></g>, 0, Math.sin(frame / 2) * 4);
    case 'shock': return g(<g stroke="#222" strokeWidth={5} strokeLinecap="round">{[-50, -20, 10, 40].map((a) => <path key={a} d={`M ${Math.cos((a - 90) * Math.PI / 180) * 18} ${Math.sin((a - 90) * Math.PI / 180) * 18} L ${Math.cos((a - 90) * Math.PI / 180) * 42} ${Math.sin((a - 90) * Math.PI / 180) * 42}`} />)}</g>);
    case 'heart': return g(<path d="M 0 16 C -30 -6 -16 -28 0 -12 C 16 -28 30 -6 0 16 Z" fill="#FF6F91" stroke="#C93A62" strokeWidth={3} />, -t * 14 + Math.sin(frame / 6) * 3);
    case 'question': return g(<g fill="none" stroke="#333" strokeWidth={7} strokeLinecap="round"><path d="M -12 -18 C -12 -36 16 -36 14 -16 C 12 -4 0 -4 0 8" /><circle cx={0} cy={22} r={2.5} fill="#333" /></g>, 0, Math.sin(frame / 8) * 6);
    case 'gloom': return g(<g stroke="#4B4A7A" strokeWidth={5} strokeLinecap="round" opacity={0.8}>{[-30, -15, 0, 15, 30].map((dx, i) => <path key={dx} d={`M ${dx} -20 L ${dx} ${10 + (i % 2) * 14}`} />)}</g>);
    case 'sparkle': return g(<g fill="#FFD84A">{[[0, 0, 1], [26, -18, 0.55], [-22, 16, 0.45]].map(([sx, sy, s], i) => { const r = 16 * s * (0.8 + 0.2 * Math.sin(frame / 4 + i * 2)); return <path key={i} d={`M ${sx} ${sy - r} Q ${sx} ${sy} ${sx + r} ${sy} Q ${sx} ${sy} ${sx} ${sy + r} Q ${sx} ${sy} ${sx - r} ${sy} Q ${sx} ${sy} ${sx} ${sy - r} Z`} />; })}</g>);
    case 'sleep': return g(<g fill="#5B6FA8" fontFamily="sans-serif" fontWeight={800}>{[0, 1, 2].map((i) => <text key={i} x={i * 16} y={-i * 20 - ((frame / 3) % 10)} fontSize={18 + i * 8} opacity={0.9 - i * 0.2}>z</text>)}</g>);
  }
};
