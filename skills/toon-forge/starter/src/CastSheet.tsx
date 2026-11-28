// Cast line-up test for 2D characters (references/character-identity.md section 5).
// Rows: colour · grayscale · silhouette · the five turns of the first character · everyone at thumbnail size.
// npx remotion still src/index.ts CastSheet out/cast.png --props='{"cast":{"ton":{"base":"office","look":{"shirt":"#E2674A"}},"mali":{"base":"vendor","body":"flat"}}}'
//   base: a FLAT_LOOKS name (body "flat", default) or a SLIM_LOOKS name (body "slim"); look: what differs; pose / expr: the signature pose.
import React from 'react';
import { AbsoluteFill, CalculateMetadataFunction } from 'remotion';
import { FLAT_LOOKS, FlatCharacter, FlatExpr, FlatLook, flatLook, flatPose } from './lib/flat';
import { SLIM_LOOKS, SlimCharacter, SlimLook } from './lib/slim';

export type CastEntry = { base?: string; body?: 'flat' | 'slim'; look?: Record<string, unknown>; pose?: string; expr?: FlatExpr; scale?: number };
export type CastSheetProps = { cast: Record<string, CastEntry>; bg?: string };

const DEMO: Record<string, CastEntry> = Object.fromEntries(Object.keys(FLAT_LOOKS).slice(0, 4).map((k) => [k, { base: k }]));
const ROW = 300;
const W = 1600;

const Body: React.FC<{ e: CastEntry; x: number; y: number; s: number; yaw?: number; rest?: boolean }> = ({ e, x, y, s, yaw, rest }) => {
  const pose = flatPose(rest ? 'rest' : e.pose ?? 'rest', yaw === undefined ? {} : { yaw });
  const scale = s * (e.scale ?? 1);
  return e.body === 'slim'
    ? <SlimCharacter x={x} y={y} scale={scale * 0.62} look={{ ...(SLIM_LOOKS[e.base ?? ''] ?? Object.values(SLIM_LOOKS)[0]), ...(e.look as Partial<SlimLook>) }} pose={pose} expr={rest ? 'neutral' : e.expr} />
    : <FlatCharacter x={x} y={y} scale={scale} look={flatLook(e.base ?? 'office', e.look as Partial<FlatLook>)} pose={pose} expr={rest ? 'neutral' : e.expr} />;
};

export const castSheetMetadata: CalculateMetadataFunction<CastSheetProps> = ({ props }) => {
  const n = Object.keys(props.cast ?? {}).length || Object.keys(DEMO).length;
  return { width: Math.max(W, n * 300), height: ROW * 4 + 120 };
};

export const CastSheet: React.FC<CastSheetProps> = ({ cast, bg = '#F4EFE6' }) => {
  const c = Object.keys(cast ?? {}).length ? cast : DEMO;
  const names = Object.keys(c);
  const width = Math.max(W, names.length * 300);
  const step = width / names.length;
  const line = (row: number, filter?: string, rest = false) => (
    <g style={{ filter }}>
      {names.map((n, i) => <Body key={n} e={c[n]} x={step * (i + 0.5)} y={ROW * (row + 1) - 24} s={0.62} rest={rest} />)}
    </g>
  );
  const first = c[names[0]];
  return (
    <AbsoluteFill style={{ background: bg }}>
      <svg viewBox={`0 0 ${width} ${ROW * 4 + 120}`} width="100%" height="100%">
        {line(0)}
        {line(1, 'grayscale(1)')}
        {line(2, 'brightness(0)', true)}
        {[0, 0.5, 1, 1.5, 2].map((yaw, i) => <Body key={yaw} e={first} x={(width * 0.62 * (i + 0.5)) / 5} y={ROW * 4 - 24} s={0.62} yaw={yaw} rest />)}
        {names.map((n, i) => <Body key={n} e={c[n]} x={width * 0.66 + i * 62} y={ROW * 4 - 24} s={0.16} />)}
        {['colour + signature pose', 'grayscale: face lightest, cast differ in value', 'silhouette at rest: can you name each one?', `turns of "${names[0]}"  ·  thumbnail size →`].map((t, i) => (
          <text key={t} x={16} y={ROW * i + 30} fontSize={22} fontFamily="sans-serif" fill="#6B6257">{t}</text>
        ))}
        {names.map((n, i) => <text key={n} x={step * (i + 0.5)} y={ROW * 4 + 70} fontSize={30} fontFamily="sans-serif" textAnchor="middle" fill="#2A241D">{n}</text>)}
      </svg>
    </AbsoluteFill>
  );
};
