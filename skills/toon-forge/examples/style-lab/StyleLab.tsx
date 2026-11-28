// Style lab: the looks and anime kit on one page each, and two short shots that use them.
//   AnimeSheet  six genre presets from lib/anime, turned, with expressions (still)
//   AnimeBodies the same six as whole figures: poses, the five turns, a walk (still)
//   AnimeTurn   every character from nine sides, heads large and whole bodies (still): check this before animating
//   InkCast     a cast sheet in thin ink + watercolour: real proportions, layered clothes, props, Thai labels (still)
//   LookSheet   one scene under every look in lib/look (still)
//   StyleMatch  the test scene under a style.json from scripts/styleref.py (still; for `styleref.py compare`)
//   WatercolorShot  a semi-realistic watercolour shot painted onto paper (150 frames)
//   WatercolorPortrait  a soft-shaded, semi-realistic character (a refchar spec) painted in watercolour (120 frames)
//   AnimeWalk   a full-body character walks in, stops, turns to camera and waves (150 frames)
//   AnimeShot   an anime cut: sky, petals, a turn to camera, speed lines and an impact frame (150 frames)
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { AnimeFigure, animeFigure, AnimeHead, animeSpec, AnimeSky, AnimeStyle, Emote, Glint, ImpactFrame, Petals, SpeedLines } from '../lib/anime';
import { Look, LookFrame, LookName, LOOKS, LookSpec, lookFromStyle, PaintIn, Splatter, WashBlock } from '../lib/look';
import { RefCharacter } from '../lib/refchar';
import { flatPose, flatStride, flatWalk, mixFlat, FLAT_STRIDE, FLAT_VIEW } from '../lib/flat';
import { SLIM_LOOKS, SLIM_POCKETS, SlimCharacter, slimJoints, type SlimHand, type SlimLook } from '../lib/slim';
import { useThaiFont } from '../lib/typography';
import type { FlatPose } from '../lib/flat';
import type { RCSpec } from '../lib/refchar';
import ninSpec from './nin.json';
const NIN = ninSpec as unknown as RCSpec;

const CAST: { style: AnimeStyle; o: Parameters<typeof animeSpec>[0] }[] = [
  { style: 'shonen', o: { hairColor: '#E0762E', eye: '#C2452D', outfit: 'hoodie', cloth: '#2F6DB5' } },
  { style: 'shoujo', o: { hair: 'long', hairColor: '#8A5A44', eye: '#4A9A7A', outfit: 'sailor', accent: '#D9483B' } },
  { style: 'moe', o: { hair: 'bob', hairColor: '#F0B6C8', eye: '#7A5AC8', outfit: 'blazer', cloth: '#6B5B95', accent: '#F2C14E' } },
  { style: 'seinen', o: { hair: 'short', hairColor: '#2B2B33', eye: '#6B7A8F', outfit: 'blazer', cloth: '#30343F', accent: '#7A2E2E', skin: '#EBC9AE' } },
  { style: 'chibi', o: { hair: 'twin', hairColor: '#7CC6E8', eye: '#2F9E8F', outfit: 'tee', cloth: '#FFD166', accent: '#EF476F' } },
  { style: 'retro', o: { hair: 'ponytail', hairColor: '#3A3F8F', eye: '#3F6FD8', outfit: 'blazer', cloth: '#B5443C', accent: '#F2C14E' } },
];
const SPECS = CAST.map((c) => animeSpec({ style: c.style, ...c.o }));

export const AnimeSheet: React.FC = () => (
  <AbsoluteFill style={{ background: '#EEF1F6' }}>
    <svg viewBox="0 0 2400 1300" width="100%" height="100%">
      {SPECS.map((s, i) => (
        <g key={i}>
          <RefCharacter uid={`a${i}`} spec={s} x={i * 400} y={10} scale={0.4} />
          <RefCharacter uid={`b${i}`} spec={s} x={i * 400} y={420} scale={0.4} pose={{ yaw: 0.5, expr: ['smile', 'open', 'cat', 'frown', 'shout', 'smile'][i], brow: i % 2, gaze: [0.6, 0] }} />
          <RefCharacter uid={`c${i}`} spec={s} x={i * 400} y={830} scale={0.4} pose={{ yaw: -0.75, pitch: 0.12, blink: i % 2 ? 1 : 0, roll: -5 }} />
          <text x={i * 400 + 200} y={1282} textAnchor="middle" fontFamily="sans-serif" fontSize={30} fill="#39405A">{CAST[i].style}</text>
        </g>
      ))}
    </svg>
  </AbsoluteFill>
);

/** One test scene: sky, hills, a house, a tree, an anime bust and a slim figure. Flat fills only; the look does the rest. */
export const TestScene: React.FC<{ frame?: number }> = ({ frame = 0 }) => (
  <g>
    <AnimeSky width={800} height={600} frame={frame} clouds={3} seed={5} />
    <path d="M 0 430 C 160 350 300 400 440 372 C 600 340 700 380 800 350 L 800 600 L 0 600 Z" fill="#7DB56A" />
    <path d="M 0 500 C 200 450 420 520 800 470 L 800 600 L 0 600 Z" fill="#5E9A52" />
    <g transform="translate(520 300)"><rect x={0} y={60} width={170} height={110} fill="#F2E3C6" /><path d="M -16 62 L 85 -6 L 186 62 Z" fill="#C4563F" /><rect x={30} y={96} width={40} height={74} fill="#7A5236" /><rect x={100} y={90} width={44} height={38} fill="#8FC7E8" /></g>
    <g transform="translate(120 300)"><rect x={-9} y={60} width={18} height={120} fill="#7A5236" /><circle cx={0} cy={30} r={64} fill="#3F8A4B" /><circle cx={-40} cy={58} r={40} fill="#4C9C56" /><circle cx={42} cy={56} r={42} fill="#357A42" /></g>
    <SlimCharacter x={330} y={575} scale={0.74} look={INK_CAST[0].look} pose={flatPose('wave')} expr="happy" shadow={false} />
    <SlimCharacter x={455} y={580} scale={0.7} look={INK_CAST[1].look} pose={flatPose('rest')} shadow={false} />
    <AnimeFigure uid="ts" fig={FIGS[1]} x={215} y={585} scale={0.78} pose={flatPose('hipsL')} expr="happy" shadow={false} />
  </g>
);

export const LookSheet: React.FC = () => {
  const names = Object.keys(LOOKS) as LookName[];
  return (
    <AbsoluteFill style={{ background: '#fff' }}>
      <svg viewBox="0 0 3280 2540" width="100%" height="100%">
        {names.map((nm, i) => {
          const x = (i % 4) * 820 + 10, y = Math.floor(i / 4) * 632 + 6, L = LOOKS[nm] as LookSpec;
          return (
            <g key={nm} transform={`translate(${x} ${y})`}>
              <rect width={800} height={600} fill={L.paper ?? '#fff'} />
              <svg width={800} height={600} viewBox="0 0 800 600"><Look look={nm} seed={i + 3}><TestScene /></Look></svg>
              <text x={8} y={624} fontFamily="sans-serif" fontSize={24} fill="#333">{nm}</text>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** --props='{"style": <contents of style.json>}' */
export const StyleMatch: React.FC<{ style?: Parameters<typeof lookFromStyle>[0] }> = ({ style = {} }) => {
  const L = lookFromStyle(style);
  return (
    <AbsoluteFill style={{ background: L.paper ?? '#fff' }}>
      <svg viewBox="0 0 800 600" width="100%" height="100%"><Look look={L}><TestScene /></Look></svg>
    </AbsoluteFill>
  );
};

export const WatercolorShot: React.FC = () => {
  const f = useCurrentFrame(); const { width: w, height: h } = useVideoConfig();
  const t = (a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const walk = interpolate(f, [40, 150], [0, 1], { extrapolateLeft: 'clamp' });
  const cam = interpolate(f, [0, 150], [1.0, 1.08]);
  return (
    <LookFrame look="watercolorReal">
      <AbsoluteFill style={{ transform: `scale(${cam})` }}>
        <svg viewBox="0 0 1080 1920" width={w} height={h}>
          <PaintIn t={t(0, 34)} cx={540} cy={520} r={900}>
            <defs><linearGradient id="wsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8DB6D9" /><stop offset="0.6" stopColor="#F3D9C4" /><stop offset="1" stopColor="#F7E9D6" /></linearGradient></defs>
            <rect x={40} y={60} width={1000} height={1180} rx={40} fill="url(#wsky)" />
            <circle cx={760} cy={520} r={110} fill="#F6C98A" opacity={0.85} />
          </PaintIn>
          <PaintIn t={t(14, 52)} cx={300} cy={1150} r={900} seed={8}>
            <path d="M 40 1120 C 240 960 420 1060 600 1000 C 800 930 940 1010 1040 960 L 1040 1500 L 40 1500 Z" fill="#8FA9B8" opacity={0.75} />
            <path d="M 40 1260 C 300 1160 520 1280 760 1200 C 900 1160 980 1200 1040 1180 L 1040 1700 L 40 1700 Z" fill="#7FA36B" />
          </PaintIn>
          <PaintIn t={t(26, 66)} cx={540} cy={1600} r={800} seed={12}>
            <path d="M 40 1470 C 360 1400 700 1480 1040 1420 L 1040 1860 L 40 1860 Z" fill="#B99A6B" />
            <path d="M 430 1860 C 470 1640 520 1520 560 1440 L 640 1436 C 640 1540 700 1680 780 1860 Z" fill="#E4D2B0" />
            <g transform="translate(200 1130)"><rect x={-14} y={150} width={28} height={300} fill="#6B4A36" /><ellipse cx={0} cy={70} rx={170} ry={150} fill="#5F8F5A" /><ellipse cx={-90} cy={150} rx={110} ry={90} fill="#6FA368" /><ellipse cx={100} cy={140} rx={120} ry={100} fill="#4F7F52" /></g>
            <Splatter x={230} y={1160} r={260} color="#5F8F5A" seed={3} opacity={0.35} />
          </PaintIn>
          <g opacity={t(36, 60)}>
            <SlimCharacter x={interpolate(walk, [0, 1], [700, 560])} y={interpolate(walk, [0, 1], [1560, 1700])} scale={interpolate(walk, [0, 1], [0.62, 0.86])} dir={-1} look={SLIM_LOOKS.mek} pose={flatWalk(f / 26)} expr="happy" />
          </g>
        </svg>
      </AbsoluteFill>
    </LookFrame>
  );
};

export const AnimeShot: React.FC = () => {
  const f = useCurrentFrame(); const { width: w, height: h } = useVideoConfig();
  const hero = SPECS[0];
  const turn = interpolate(f, [20, 46], [-0.8, 0.1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.6)) });
  const hit = interpolate(f, [86, 94], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const rush = f >= 94;
  const push = interpolate(f, [0, 86, 94, 150], [1, 1.06, 1.5, 1.62], { easing: Easing.out(Easing.quad) });
  const blink = f % 70 > 64 ? 1 : 0;
  return (
    <ImpactFrame t={hit}>
      <LookFrame look={rush ? 'shonen' : 'animeFilm'}>
        <svg viewBox="0 0 1080 1920" width={w} height={h}>
          <AnimeSky width={1080} height={1920} frame={f} time={rush ? 'sunset' : 'day'} horizon={0.8} />
          <path d="M 0 1560 C 300 1500 700 1540 1080 1480 L 1080 1920 L 0 1920 Z" fill={rush ? '#3A2E52' : '#4E8F5A'} />
          <g transform={`translate(540 1000) scale(${push}) translate(-540 -1000)`}>
            <RefCharacter spec={hero} x={90} y={640} scale={0.9} pose={{ yaw: turn, blink, expr: rush ? 'shout' : f > 50 ? 'smile' : 'neutral', brow: rush ? -1 : 0.4, roll: rush ? -4 : 0, pitch: rush ? -0.1 : 0 }} />
            <Glint x={470} y={1050} t={interpolate(f, [60, 80], [0, 1])} size={70} />
            <Emote kind="vein" x={760} y={860} t={interpolate(f, [96, 102], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} frame={f} size={1.6} />
          </g>
          {rush ? <SpeedLines width={1080} height={1920} frame={f} cx={540} cy={1040} clear={0.5} color="#1B1030" opacity={0.85} /> : <Petals width={1080} height={1920} frame={f} n={36} />}
        </svg>
      </LookFrame>
    </ImpactFrame>
  );
};

/** Semi-realistic watercolour: the character is modelled with soft gradients (a refchar spec), the look turns it into paint. */
export const WatercolorPortrait: React.FC = () => {
  const f = useCurrentFrame(); const { width: w, height: h } = useVideoConfig();
  const t = (a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const yaw = interpolate(f, [30, 110], [-0.35, 0.25], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin) });
  const blink = f % 64 > 59 ? 1 : 0;
  return (
    <LookFrame look={{ ...LOOKS.watercolorReal, wobble: 3, boil: 6, granulate: 0.36 }}>
      <svg viewBox="0 0 1080 1920" width={w} height={h}>
        <PaintIn t={t(0, 30)} cx={540} cy={900} r={760} seed={5}>
          <ellipse cx={520} cy={860} rx={470} ry={640} fill="#BFD8D2" opacity={0.8} />
          <ellipse cx={700} cy={620} rx={260} ry={300} fill="#F1C9A8" opacity={0.6} />
          <Splatter x={250} y={1420} r={220} color="#7FB0A8" seed={9} />
          <Splatter x={860} y={380} r={160} color="#E8A77C" seed={4} n={9} />
        </PaintIn>
        <PaintIn t={t(12, 50)} cx={540} cy={1000} r={820} seed={2}>
          <RefCharacter spec={NIN} x={30} y={560} scale={1.02} pose={{ yaw, blink, expr: f > 70 ? 'smile' : 'neutral', gaze: [yaw * 1.5, 0], roll: yaw * 6 }} />
        </PaintIn>
      </svg>
    </LookFrame>
  );
};

const FIGS = CAST.map((c, i) => animeFigure({ style: c.style, ...c.o, skirt: i === 1 || i === 2 || i === 4, shorts: i === 0, bottom: i === 0 ? '#3A3F4F' : undefined }));
const POSES = ['cheer', 'wave', 'think', 'hipsL', 'present', 'point'] as const;
const EXPRS = ['laugh', 'happy', 'worried', 'smug', 'shocked', 'angry'] as const;

export const AnimeBodies: React.FC = () => (
  <AbsoluteFill style={{ background: '#EEF1F6' }}>
    <svg viewBox="0 0 2400 1500" width="100%" height="100%">
      {FIGS.map((fg, i) => <AnimeFigure key={i} uid={`p${i}`} fig={fg} x={200 + i * 400} y={690} scale={1.35} pose={flatPose(POSES[i])} expr={EXPRS[i]} />)}
      {[0, 0.5, 1, 1.5, 2].map((yaw, i) => <AnimeFigure key={yaw} uid={`t${i}`} fig={FIGS[1]} x={170 + i * 250} y={1440} scale={1.35} pose={flatPose('rest', { yaw })} />)}
      {[0, 0.25, 0.5, 0.75].map((ph, i) => <AnimeFigure key={ph} uid={`w${i}`} fig={FIGS[0]} x={1480 + i * 250} y={1440} scale={1.35} pose={flatStride(ph, { yaw: FLAT_VIEW.side })} expr="happy" />)}
    </svg>
  </AbsoluteFill>
);

export const AnimeWalk: React.FC = () => {
  const f = useCurrentFrame(); const { width: w, height: h } = useVideoConfig();
  const S = 2.5, cycle = 26, stop = 78; // frames per stride cycle; the walk ends on a whole cycle so both feet are planted
  const ph = Math.min(f, stop) / cycle;
  const x = -120 + ph * FLAT_STRIDE * S * 1.25;
  const turn = interpolate(f, [stop, stop + 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const wave = interpolate(f, [stop + 14, stop + 24], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(2)) });
  const side = flatStride(ph, { yaw: FLAT_VIEW.side });
  const front = flatPose('wave', { elR: -28 + Math.sin(f / 2.6) * 22 * wave, bob: Math.sin(f / 9) * 1.5 });
  const pose = f < stop ? side : mixFlat(mixFlat(side, flatPose('rest'), turn), front, wave);
  return (
    <LookFrame look="animeFilm">
      <svg viewBox="0 0 1080 1920" width={w} height={h}>
        <AnimeSky width={1080} height={1920} frame={f} horizon={0.78} clouds={6} />
        <path d="M 0 1500 C 300 1440 760 1470 1080 1420 L 1080 1920 L 0 1920 Z" fill="#6DB36A" />
        <path d="M 0 1640 C 400 1600 700 1650 1080 1610 L 1080 1920 L 0 1920 Z" fill="#59A05A" />
        <AnimeFigure fig={FIGS[1]} x={x} y={1700} scale={S} pose={pose} expr={f > stop + 10 ? 'happy' : 'neutral'} blink={f % 60 > 55 ? 1 : 0} handR={wave > 0.5 ? 'open' : 'relaxed'} />
        <Petals width={1080} height={1920} frame={f} n={30} />
      </svg>
    </LookFrame>
  );
};

const TURN = [0, 30, 60, 90, 135, 180, -135, -90, -30];
export const AnimeTurn: React.FC = () => (
  <AbsoluteFill style={{ background: '#EEF1F6' }}>
    <svg viewBox="0 0 2700 3900" width="100%" height="100%">
      {TURN.map((d, c) => <text key={d} x={150 + c * 300} y={40} textAnchor="middle" fontFamily="sans-serif" fontSize={30} fill="#39405A">{d}°</text>)}
      {FIGS.map((fg, r) => TURN.map((d, c) => (
        <g key={`${r}-${c}`}>
          <g transform={`translate(${c * 300 + 20} ${r * 640 + 60}) scale(0.26)`}><AnimeHead uid={`h${r}-${c}`} spec={fg.spec} opts={fg.opts} yaw={d} expr={c % 3 === 1 ? 'smile' : c % 3 === 2 ? 'open' : 'neutral'} /></g>
          <AnimeFigure uid={`f${r}-${c}`} fig={fg} x={c * 300 + 150} y={r * 640 + 670} scale={0.92} pose={flatPose('rest', { yaw: Math.abs(d) / 90 })} dir={d < 0 ? -1 : 1} />
        </g>
      )))}
    </svg>
  </AbsoluteFill>
);

// ---- thin ink + watercolour cast sheet (the look of a hand-painted model sheet)
const INK = '#3A2C2A', OUT = { color: INK, width: 1.15 };
type Member = { name: string; note: string; wash: string; scale: number; look: SlimLook; pose: Partial<FlatPose>; handL?: SlimHand; handR?: SlimHand; prop?: (hand: [number, number], ground: number) => React.ReactNode };
const base = { outline: OUT, headScale: 0.8, ink: INK, sole: '#D9D2C6' };
const INK_CAST: Member[] = [
  { name: '1. ตัวเอก', note: 'หนุ่มหาเช้ากินค่ำ ผู้เจอประตู', wash: '#FFC98A', scale: 2.02,
    look: { ...base, skin: '#E9B694', hair: '#3A2A26', hairStyle: 'wavy', top: '#F3EEE4', coat: { color: '#D8664A' }, bottom: '#3F5E8C', shoe: '#F1EEE8' },
    pose: { shR: 28, elR: 112 }, handR: 'open', prop: (h) => <g><circle cx={h[0] + 4} cy={h[1] - 16} r={15} fill="#E8B23A" stroke={INK} strokeWidth={2} /><circle cx={h[0]} cy={h[1] - 20} r={5} fill="#F8E08A" /></g> },
  { name: '2. คนใกล้ตัว', note: 'น้องสาวที่เริ่มสงสัยเงินของพี่', wash: '#A6E3C8', scale: 1.86,
    look: { ...base, skin: '#EFC2A2', hair: '#2A2022', hairStyle: 'bun', top: '#E3BC4C', neckline: 'vneck', bottom: '#EFC2A2', skirt: '#5E9C80', skirtLen: 128, shoe: '#F1EEE8', build: 0.9, lashes: true },
    pose: { shL: 7, elL: 5 }, prop: (h) => <g><path d={`M${h[0] - 34} ${h[1] + 6} L${h[0] + 24} ${h[1] + 2} L${h[0] + 28} ${h[1] + 86} L${h[0] - 36} ${h[1] + 90} Z`} fill="#D9C6A0" stroke={INK} strokeWidth={2} strokeLinejoin="round" /></g> },
  { name: '3. คนจากต่างโลก', note: 'พ่อค้าคนกลางฝั่งโน้น ผู้รู้กฎของประตู', wash: '#CDB4F5', scale: 2.16,
    look: { ...base, skin: '#EAD3D6', hair: '#CFC8E6', hairStyle: 'long', top: '#7E5CC0', neckline: 'vneck', sash: '#E0B040', bottom: '#2C3A6E', skirt: '#4A6CB8', skirtLen: 176, shoe: '#2C3A6E', build: 0.96 },
    pose: { shR: 24, elR: 50 }, handR: 'fist', prop: (h, g) => <g><path d={`M${h[0] + 4} ${h[1] - 150} L${h[0] + 4} ${g}`} stroke={INK} strokeWidth={13} strokeLinecap="round" /><path d={`M${h[0] + 4} ${h[1] - 150} L${h[0] + 4} ${g}`} stroke="#9A6A46" strokeWidth={9} strokeLinecap="round" /><circle cx={h[0] + 4} cy={h[1] - 172} r={26} fill="#D8C8F4" stroke={INK} strokeWidth={2} /><circle cx={h[0] - 4} cy={h[1] - 180} r={9} fill="#fff" opacity={0.8} /></g> },
  { name: '4. คู่ปรับ', note: 'นักลงทุนเลือดเย็นที่อยากได้ประตู', wash: '#A9CBEE', scale: 2.06,
    look: { ...base, skin: '#E9BFA0', hair: '#1E1C22', hairStyle: 'buzz', top: '#F4F1EA', neckline: 'shirt', coat: { color: '#2F4470', length: 132 }, bottom: '#23283A', shoe: '#2A2226', glasses: true },
    pose: SLIM_POCKETS, handL: 'pocket', handR: 'pocket' },
  { name: '5. เจ้าหนี้', note: 'เสี่ยผู้มีอิทธิพล เจ้าของหนี้ก้อนเดิม', wash: '#FFC49C', scale: 1.9,
    look: { ...base, skin: '#D9A07A', hair: '#A9A4A8', hairStyle: 'buzz', top: '#F0E6CF', neckline: 'shirt', coat: { color: '#8C4A34', sleeveless: true }, bottom: '#4A3A32', shoe: '#33262A', mustache: true, old: true, build: 1.08 },
    pose: { shR: 13, elR: 9 }, handR: 'fist', prop: (h, g) => <g><path d={`M${h[0] + 2} ${h[1] + 6} L${h[0] + 2} ${g}`} stroke={INK} strokeWidth={9} strokeLinecap="round" /><path d={`M${h[0] + 2} ${h[1] + 6} L${h[0] + 2} ${g}`} stroke="#5A3A2C" strokeWidth={5.5} strokeLinecap="round" /></g> },
];

export const InkCast: React.FC<{ title?: string }> = ({ title = 'ชีตตัวละคร: หมึกบาง + สีน้ำซึมฟุ้ง' }) => {
  const font = useThaiFont('Mali');
  return (
    <AbsoluteFill>
    <LookFrame look="inkWash">
      <svg viewBox="0 0 1920 1080" width="100%" height="100%">
        {INK_CAST.map((m, i) => (
          <g key={m.name}>
            <WashBlock x={62 + i * 384} y={130} width={260} height={770} color={m.wash} seed={i + 2} opacity={0.72} />
            <WashBlock x={57 + i * 384} y={924} width={270} height={30} color="#8E86B0" seed={i + 9} opacity={0.5} ragged={8} />
          </g>
        ))}
        {INK_CAST.map((m, i) => {
          const x = 192 + i * 384, y = 930, pose = flatPose('rest', m.pose), j = slimJoints(pose, m.look), hand = (m.pose.shL !== undefined && m.pose.shR === undefined ? j.L : j.R).H;
          return (
            <g key={m.name}>
              <SlimCharacter x={x} y={y} scale={m.scale} look={m.look} pose={pose} handL={m.handL} handR={m.handR} shadow={false} expr={i === 3 || i === 4 ? 'angry' : i === 0 ? 'happy' : 'neutral'} />
              {m.prop ? <g transform={`translate(${x} ${y}) scale(${m.scale})`}>{m.prop(hand as [number, number], 0)}</g> : null}
            </g>
          );
        })}
      </svg>
    </LookFrame>
    {/* lettering sits on top of the paint, outside the look, so small Thai marks stay sharp */}
    <AbsoluteFill>
      <svg viewBox="0 0 1920 1080" width="100%" height="100%">
        <text x={50} y={64} fontFamily={font} fontWeight={700} fontSize={34} fill={INK}>{title}</text>
        {INK_CAST.map((m, i) => (
          <g key={m.name}>
            <text x={192 + i * 384} y={994} textAnchor="middle" fontFamily={font} fontWeight={700} fontSize={30} fill={INK}>{m.name}</text>
            <text x={192 + i * 384} y={1026} textAnchor="middle" fontFamily={font} fontSize={17} fill={INK}>{m.note}</text>
          </g>
        ))}
      </svg>
    </AbsoluteFill>
    </AbsoluteFill>
  );
};
