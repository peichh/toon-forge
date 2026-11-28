// Cut-out puppet lab: check a rig made by scripts/cutout.py before using it in a film.
//   CutoutPoses: the joints in eight poses (rest and T first: every pivot shows there)   CutoutWalk: idle, wave, walk, jump
// Replace puppet.rig.json with your own rig (cutout.py rig <dir> ... --embed --out src/cutout-lab/puppet.rig.json).
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { CutoutPuppet, CutRig } from '../lib/cutout';
import { FlatPose, flatIdle, flatJump, flatPose, flatWalk, mixFlat } from '../lib/flat';
import rigJson from './puppet.rig.json';

const rig = rigJson as unknown as CutRig;
const POSES: [string, Partial<FlatPose>][] = [
  ['rest', flatPose('rest')], ['T', flatPose('rest', { shL: 90, elL: 0, shR: 90, elR: 0 })], ['wave', flatPose('wave')], ['handsUp', flatPose('handsUp')],
  ['shocked', flatPose('shocked')], ['think', flatPose('think')], ['step', flatWalk(0.25)], ['sit', flatPose('sit')],
];

export const CutoutPoses: React.FC = () => {
  const { width, height } = useVideoConfig(), cw = width / 4, ch = height / 2;
  return (
    <AbsoluteFill style={{ background: '#F4F1EA' }}>
      <svg width={width} height={height}>
        {POSES.map(([name, pose], i) => {
          const x = (i % 4) * cw + cw / 2, y = Math.floor(i / 4) * ch + ch - 70;
          return (
            <g key={name}>
              <line x1={x - cw / 2 + 30} x2={x + cw / 2 - 30} y1={y} y2={y} stroke="#C9C2B4" strokeWidth={2} />
              <CutoutPuppet rig={rig} x={x} y={y} height={ch - 190} pose={pose} />
              <text x={x} y={y + 46} textAnchor="middle" fontFamily="sans-serif" fontSize={26} fill="#5B564C">{name}</text>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

export const CutoutWalk: React.FC = () => {
  const f = useCurrentFrame(), { width, height } = useVideoConfig(), ground = height * 0.8;
  // 0-40 idle and wave · 40-130 walk across · 130-end jump
  const wave = interpolate(f, [6, 14, 30, 38], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const walking = f >= 40 && f < 130, t = Math.max(0, Math.min(90, f - 40));
  const x = interpolate(t, [0, 90], [width * 0.24, width * 0.72]);
  let pose: FlatPose = flatIdle(mixFlat(flatPose('rest'), flatPose('wave', { elR: 40 + 22 * Math.sin(f / 2) }), wave), f);
  if (walking) pose = flatWalk(t / 22);
  if (f >= 130) pose = flatIdle(flatPose('rest', flatJump(f - 136, 30, 40)), f);
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(#CFE9F7, #F3F8EE 62%)' }}>
      <svg width={width} height={height}>
        <rect x={0} y={ground - 8} width={width} height={height} fill="#BFD8A6" />
        <CutoutPuppet rig={rig} x={x} y={ground} height={height * 0.5} pose={pose} />
      </svg>
    </AbsoluteFill>
  );
};
