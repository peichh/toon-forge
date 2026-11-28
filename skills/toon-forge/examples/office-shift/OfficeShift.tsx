// Office Shift: a rich interior episode — daylight through a window wall with a real city behind it, towers of
// paperwork, a tired clerk, and a toppling-stack gag. Demonstrates lib/props.tsx (books, laptop, desk, chair,
// cabinet, plant, shelf, ceiling panels, light shafts) with the toon characters. Vertical 9:16.
import React from 'react';
import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame, useVideoConfig, spring } from 'remotion';
import { CameraRig, Stage3D } from '../lib/three';
import { LOOKS, ToonCharacter, ToonLights, blinkAt, look } from '../lib/toon';
import { Book, BookStack, Bookshelf, CeilingPanel, stackHeight, CityBackdrop, ContactShade, DeskLamp, FilingCabinet, Laptop, LightShaft, Mug, OfficeChair, OfficeDesk, Papers, PenCup, PottedPlant, RoomShell, SunPatch, WindowWall } from '../lib/props';
import { StoryTimeline, Subtitles, StoryAudio, mouthOf } from '../lib/story';
import { breathe, pose, posesAt } from '../lib/pose';
import { useThaiFont } from '../lib/typography';
import { Vignette } from '../lib/atmosphere';
import timeline from './timeline.json';
import script from './script.json';

const T = timeline as StoryTimeline;
export const OFFICE_TOTAL = T.total;
const R = (d: number) => (d * Math.PI) / 180;
const ease = (f: number, a: number, b: number, from: number, to: number) =>
  interpolate(f, [a, b], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });

const WORKER = look('clerk', {
  skin: '#E9B98E', shirt: '#4E7FA6', shirt2: '#F2ECDC', pants: '#3A4055', shoes: '#2A2A32',
  hair: 'cap', hairColor: '#26202C', eyes: 'big', iris: '#4A3226', glasses: '#3B2A2A', tie: '#E8B23C',
  nose: true, head: 0.4, build: 1.02, sleeves: 'long', });

type S = { f: number; abs: number; dur: number; font: string };
const face = (abs: number, extra: object = {}) => ({ mouth: mouthOf(T, 'worker', abs), blink: blinkAt(abs, 3), ...extra });

// the desk and its dressing, shared by every shot so the room never jumps
const DESK: [number, number, number] = [0.15, 0, -1.15];
const WORKER_POS: [number, number, number] = [0.12, 0, -2.02];
const DTOP = 0.765;

/** The wobbling tower: n-4 books are a static stack, the top 4 are placed by the scene so they can fall. */
export const Tower: React.FC<{ f: number; crashAt: number; position: [number, number, number]; n?: number; seed?: number }> = ({ f, crashAt, position, n = 17, seed = 11 }) => {
  const wob = f > crashAt - 34 && f < crashAt + 6 ? Math.sin((f - crashAt + 34) * 0.55) * 0.02 * Math.min(1, (f - crashAt + 34) / 20) : 0;
  const top: { x: number; z: number; rot: number; h: number; w: number; d: number; col: string }[] = [
    { x: 0.02, z: 0.01, rot: 0.12, h: 0.042, w: 0.27, d: 0.19, col: '#D95F43' },
    { x: -0.015, z: -0.01, rot: -0.2, h: 0.05, w: 0.25, d: 0.18, col: '#4E8FBF' },
    { x: 0.03, z: 0.015, rot: 0.3, h: 0.038, w: 0.26, d: 0.17, col: '#E8B23C' },
    { x: -0.01, z: 0, rot: -0.08, h: 0.046, w: 0.24, d: 0.18, col: '#5FA06A' },
  ];
  const baseH = stackHeight(n - 4, seed);
  return (
    <group position={position} rotation={[0, 0, wob]}>
      <BookStack n={n - 4} seed={seed} lean={0.55} />
      {top.map((b, i) => {
        const t0 = crashAt + i * 22, y0 = baseH + i * 0.047;
        const falling = f >= t0;
        const p = falling ? Math.min(1, (f - t0) / 26) : 0;
        const drop = Math.min(p * p * (y0 + 0.32), y0 - 0.02 - i * 0.012); // accelerating fall that lands flat on the desk, slightly stacked
        const tip = falling ? Math.min(1, (f - t0) / 20) : 0;
        const settle = falling ? Math.min(1, (f - t0) / 34) : 0; // rotation grows then settles near-flat
        const drift = i === 3 ? 0.55 : 0.2 + i * 0.06;
        return (
          <group key={i} position={[b.x + tip * drift * (0.4 + i * 0.2), y0 + b.h / 2 - drop, b.z + tip * (0.12 + i * 0.05)]}
            rotation={[settle * 0.15 + tip * 0.35 * (1 - settle), b.rot + tip * 0.8, settle * (0.12 + i * 0.05) + tip * 0.5 * (1 - settle)]}>
            <Book w={b.w} h={b.h} d={b.d} color={b.col} />
          </group>
        );
      })}
    </group>
  );
};

/** The full office interior. Everything static lives here; animated props are passed as children. */
export const OfficeInterior: React.FC<{ children?: React.ReactNode; shafts?: boolean }> = ({ children, shafts = true }) => (
  <group>
    <RoomShell w={7.4} h={3.3} d={7} wall="#D6AC9E" wallSide="#CBA196" floor="#B08163" ceiling="#EDE4D6" position={[0, 0, 0.4]} back={false} />
    <WindowWall w={6.6} h={3.3} cols={4} rows={2} wall="#D6AC9E" position={[0, 0, -3.1]} />
    <CityBackdrop position={[0, 0, -8.6]} width={26} />
    <CeilingPanel position={[-1.1, 3.295, -0.9]} light glow={0.85} />
    <CeilingPanel position={[1.5, 3.295, 0.6]} glow={0.85} />
    {shafts && <>
      <LightShaft position={[-1.6, 2.95, -3.05]} rotation={[R(6), R(-16), 0]} width={2.1} opacity={0.12} />
      <LightShaft position={[0.7, 2.95, -3.05]} rotation={[R(6), R(-16), 0]} width={1.4} opacity={0.09} />
      <SunPatch position={[-0.2, 0.006, -0.5]} size={[3.2, 4.2]} opacity={0.17} rotation={[0, R(-18), 0]} />
    </>}
    <OfficeDesk w={1.75} position={DESK} color="#7A5343" top="#A0715B" />
    <OfficeChair position={[0.12, 0, -2.18]} rotation={[0, R(4), 0]} />
    <Laptop position={[0.34, DTOP, -1.48]} rotation={[0, R(-14), 0]} scale={1.05} open={72} screen="#4E6E9E" glow={0.9} />
    <Mug position={[0.82, DTOP, -1.28]} />
    <PenCup position={[-0.32, DTOP, -1.32]} />
    <Papers position={[0.68, DTOP, -1.05]} rotation={[0, R(-8), 0]} n={9} />
    <DeskLamp position={[-0.62, DTOP, -1.35]} rotation={[0, R(160), 0]} on={false} />
    <FilingCabinet position={[1.85, 0, -0.7]} rotation={[0, R(-14), 0]} />
    <PottedPlant position={[-2.5, 0, -2.75]} scale={1.5} seed={5} />
    <PottedPlant position={[2.55, 0, -2.8]} scale={1.1} seed={9} pot="#5E6E8E" />
    <Bookshelf position={[-3.28, 0, -1.1]} rotation={[0, R(90), 0]} w={1.3} seed={6} />
    <BookStack n={5} seed={21} position={[1.82, 1.15, -0.68]} lean={0.2} scale={0.9} />
    <ContactShade position={[DESK[0], 0.004, DESK[2] - 0.3]} size={[2.4, 1.9]} opacity={0.16} />
    <ContactShade position={[1.85, 0.004, -0.7]} size={[0.9, 0.9]} opacity={0.15} />
    {children}
  </group>
);

const OfficeLights: React.FC = () => (
  <>
    <ToonLights from={[-2.8, 5.8, -5.5]} key_={1.9} color="#FFDFAF" sky="#FFF0DC" ground="#8A6A58" fill={1.3} area={9} />
    <directionalLight position={[-1.5, 2.8, 6]} intensity={1.7} color="#E8EEFF" />
    <directionalLight position={[2.5, 1.6, 4]} intensity={0.5} color="#FFE8D0" />
  </>
);

/** Typing at the laptop: arms on the desk, elbows bouncing out of phase, head bowed a little. */
const typing = (f: number) => pose('sit', {
  bob: -0.13, head: 7, lean: 4,
  shL: 46, shR: 46, elL: 62 + Math.sin(f * 0.55) * 4, elR: 62 + Math.sin(f * 0.55 + 2.4) * 4,
});

const Wide: React.FC<S> = ({ f, abs, dur }) => {
  const z = ease(f, 0, dur, 4.6, 3.9), y = ease(f, 0, dur, 2.0, 1.88);
  const peek = f > dur * 0.55 ? Math.sin((f - dur * 0.55) * 0.06) * 14 : 0;
  return (<>
    <Stage3D tone="none" background="#D6AC9E" fov={40}>
      <CameraRig position={[0.3, y, z]} target={[0.05, 1.42, -2.2]} shake={0.008} />
      <OfficeLights />
      <OfficeInterior>
        <group position={[-0.48, DTOP, -1.5]} scale={[1.28, 1.28, 1.28]}><Tower f={f} crashAt={1e9} position={[0, 0, 0]} n={14} seed={11} /></group>
        <group position={[0.82, DTOP, -1.55]} scale={[1.28, 1.28, 1.28]}><BookStack n={19} seed={31} lean={0.35} /></group>
        <group position={[-0.45, DTOP, -0.95]} rotation={[0, R(6), 0]}><BookStack n={5} seed={41} lean={0.2} scale={0.95} /></group>
      </OfficeInterior>
      <ToonCharacter look={WORKER} pose={breathe(typing(abs), abs)} position={WORKER_POS} yaw={0}
        face={face(abs)} headYaw={-peek} />
    </Stage3D>
    <Vignette strength={0.32} />
  </>);
};

const Close: React.FC<S> = ({ f, abs, dur }) => {
  const z = ease(f, 0, dur, 1.05, 0.8);
  const tired = 0.3 + Math.sin(abs * 0.04) * 0.08;
  return (<>
    <Stage3D tone="none" background="#D6AC9E" fov={34}>
      <CameraRig position={[0.14, 1.5, z]} target={[0.1, 1.22, -2.0]} shake={0.006} />
      <OfficeLights />
      <OfficeInterior shafts={false}>
        <group position={[-0.48, DTOP, -1.5]} scale={[1.28, 1.28, 1.28]}><Tower f={f} crashAt={1e9} position={[0, 0, 0]} n={14} seed={11} /></group>
        <group position={[0.82, DTOP, -1.55]} scale={[1.28, 1.28, 1.28]}><BookStack n={19} seed={31} lean={0.35} /></group>
        <group position={[-0.45, DTOP, -0.95]} rotation={[0, R(6), 0]}><BookStack n={5} seed={41} lean={0.2} scale={0.95} /></group>
      </OfficeInterior>
      <ToonCharacter look={WORKER} pose={breathe(typing(abs), abs, 0.6)} position={WORKER_POS} yaw={0}
        face={{ ...face(abs, { brow: 'sad', gaze: [0, -0.2] }), blink: Math.max(blinkAt(abs, 3), tired) }} />
    </Stage3D>
    <Vignette strength={0.4} />
  </>);
};

const Crash: React.FC<S> = ({ f, abs, dur }) => {
  const { fps } = useVideoConfig();
  const crashAt = Math.round(1.7 * fps); // matches the first sfx in script.json (1.9 s) minus the fall time
  const alarm = f > crashAt - 30;
  const jump = spring({ frame: Math.max(0, f - (crashAt - 28)), fps, config: { damping: 11, stiffness: 210 } });
  const react = alarm
    ? posesAt(f, [
        [0, typing(0)],
        [crashAt - 30, typing(0)],
        [crashAt - 8, pose('sit', { bob: -0.13, head: -14, lean: -5, shL: 132, shR: 132, elL: 26, elR: 26 })],
        [crashAt + 95, pose('sit', { bob: -0.13, head: -10, lean: -3, shL: 120, shR: 126, elL: 30, elR: 30 })],
        [crashAt + 140, pose('sit', { bob: -0.13, head: 6, lean: 7, shL: 40, shR: 40, elL: 58, elR: 58 })],
      ])
    : typing(f);
  const wide = ease(f, 0, 24, 4.3, 3.95);
  return (<>
    <Stage3D tone="none" background="#D6AC9E" fov={40}>
      <CameraRig position={[0.34, 1.92, wide]} target={[0.05, 1.4, -2.2]} shake={alarm ? 0.02 : 0.008} />
      <OfficeLights />
      <OfficeInterior>
        <group position={[-0.48, DTOP, -1.5]} scale={[1.28, 1.28, 1.28]}><Tower f={f} crashAt={crashAt} position={[0, 0, 0]} n={14} seed={11} /></group>
        <group position={[0.82, DTOP, -1.55]} scale={[1.28, 1.28, 1.28]}><BookStack n={19} seed={31} lean={0.35} /></group>
        <group position={[-0.45, DTOP, -0.95]} rotation={[0, R(6), 0]}><BookStack n={5} seed={41} lean={0.2} scale={0.95} /></group>
      </OfficeInterior>
      <group position={[0, jump * 0.03, 0]}>
        <ToonCharacter look={WORKER} pose={breathe(react, abs)} position={WORKER_POS} yaw={0}
          face={face(abs, alarm ? { brow: 'up', gaze: [-0.5, 0.9] } : {})} headYaw={alarm ? -18 : 0} />
      </group>
    </Stage3D>
    <Vignette strength={0.32} />
  </>);
};

const SHOTS: Record<string, React.FC<S>> = { wide: Wide, close: Close, crash: Crash };
const Shot: React.FC<{ id: string; start: number; dur: number; font: string }> = ({ id, start, dur, font }) => {
  const f = useCurrentFrame(); const C = SHOTS[id];
  return <C f={f} abs={start + f} dur={dur} font={font} />;
};

export const OfficeShift: React.FC<{ subs?: boolean }> = ({ subs = true }) => {
  const font = useThaiFont('Prompt');
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {T.scenes.map((s) => <Sequence key={s.id} from={s.from} durationInFrames={s.dur}><Shot id={s.id} start={s.from} dur={s.dur} font={font} /></Sequence>)}
      <Subtitles tl={T} family={font} show={subs} names={script.cast} bottom={230} size={56} />
      <StoryAudio tl={T} />
    </AbsoluteFill>
  );
};
