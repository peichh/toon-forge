// Cut-out puppet lab: a character cut from generated parts sheets (front, side and back sets, face and hand variants)
// and a generated background. Use it to check your own rigs before a film.
//   CutoutPoses: every view in the poses that show the joints (rest and T first)
//   CutoutScene: walks in, turns to the camera, waves with an open palm, talks, blinks, points, jumps, looks away, walks off
// Replace the three rig files with your own (references/cutout.md) and park.jpg with your own background.
import React from 'react';
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { CutoutActor, CutoutPuppet, CutRig, CutRigs, cutoutLayout } from '../lib/cutout';
import { FLAT_STRIDE, FlatPose, flatIdle, flatJump, flatPose, flatStride, flatWalk, mixFlat } from '../lib/flat';
import frontJson from './front.rig.json';
import sideJson from './side.rig.json';
import backJson from './back.rig.json';
import park from './park.jpg';

const rigs: CutRigs = { front: frontJson as unknown as CutRig, side: sideJson as unknown as CutRig, back: backJson as unknown as CutRig };
const T = { shL: 90, elL: 0, shR: 90, elR: 0 };
const ROWS: [string, CutRig, [string, Partial<FlatPose>][]][] = [
  ['front', rigs.front, [['rest', flatPose('rest')], ['T', flatPose('rest', T)], ['wave', flatPose('wave')], ['handsUp', flatPose('handsUp')], ['think', flatPose('think')], ['sit', flatPose('sit')]]],
  ['side', rigs.side!, [['rest', flatPose('rest')], ['arms forward', flatPose('rest', T)], ['stride 0', flatStride(0)], ['stride .25', flatStride(0.25)], ['stride .5', flatStride(0.5)], ['stride .75', flatStride(0.75)]]],
  ['back', rigs.back!, [['rest', flatPose('rest')], ['T', flatPose('rest', T)], ['wave', flatPose('wave')], ['handsUp', flatPose('handsUp')], ['step', flatWalk(0.25)], ['sit', flatPose('sit')]]],
];

export const CutoutPoses: React.FC = () => {
  const { width, height } = useVideoConfig(), cw = width / 6, ch = height / 3;
  return (
    <AbsoluteFill style={{ background: '#F4F1EA' }}>
      <svg width={width} height={height}>
        {ROWS.map(([view, rig, poses], r) => poses.map(([name, pose], i) => {
          const x = i * cw + cw / 2, y = r * ch + ch - 70;
          return (
            <g key={view + name}>
              <line x1={x - cw / 2 + 30} x2={x + cw / 2 - 30} y1={y} y2={y} stroke="#C9C2B4" strokeWidth={2} />
              <CutoutPuppet rig={rig} x={x} y={y} height={ch - 190} pose={pose} />
              <text x={x} y={y + 46} textAnchor="middle" fontFamily="sans-serif" fontSize={26} fill="#5B564C">{view} · {name}</text>
            </g>
          );
        }))}
      </svg>
    </AbsoluteFill>
  );
};

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const CutoutScene: React.FC = () => {
  const f = useCurrentFrame(), { width, height } = useVideoConfig();
  const H = height * 0.6, ground = height * 0.88, side = cutoutLayout(rigs.side!);
  const cycle = 26, step = (FLAT_STRIDE * side.unit * H) / side.restHeight; // px the body travels in one walk cycle
  // 0-96 walk in · 96-110 turn to camera · 110-180 wave · 180-250 talk and point · 250-292 jump · 292-312 turn away
  // · 312-350 look at the park · 350-362 turn to the side · 362-end walk off
  const stop = width * 0.42, inT = Math.min(f, 96), outT = Math.max(0, f - 362);
  const x = stop - ((96 - inT) / cycle) * step + (outT / cycle) * step;
  const yaw = interpolate(f, [96, 110, 292, 312, 350, 362], [1, 0, 0, 2, 2, 1], clamp);
  const wave = interpolate(f, [112, 122, 168, 180], [0, 1, 1, 0], clamp), point = interpolate(f, [190, 202, 236, 248], [0, 1, 1, 0], clamp);
  let pose: FlatPose;
  if (f < 96) pose = flatStride(inT / cycle);
  else if (f >= 362) pose = flatStride(outT / cycle);
  else {
    pose = mixFlat(flatPose('rest'), flatPose('wave', { elR: 30 + 26 * Math.sin(f / 2.2) }), wave);
    pose = mixFlat(pose, flatPose('rest', { shL: 78, elL: 8, head: -6 }), point);
    if (f >= 250 && f < 292) pose = flatPose('rest', flatJump(f - 252, 34, 46));
    pose = flatIdle(pose, f);
  }
  const talking = (f >= 124 && f < 166) || (f >= 196 && f < 244), syll = Math.floor(f / 4) % 3;
  const head = f >= 262 && f < 284 ? 'headShout' : talking && syll === 0 ? 'headShout' : talking && syll === 1 ? 'headTalk' : f % 78 < 4 ? 'headBlink' : undefined;
  return (
    <AbsoluteFill style={{ background: '#8CCBF5' }}>
      <Img src={park} style={{ position: 'absolute', width: '100%', bottom: -height * 0.03 }} />
      <svg width={width} height={height} style={{ position: 'absolute' }}>
        <CutoutActor rigs={rigs} x={x} y={ground} height={H} pose={{ ...pose, yaw }} swap={{ head, handL: point > 0.5 ? 'handLPoint' : undefined }} shadow={0.22} />
      </svg>
    </AbsoluteFill>
  );
};
