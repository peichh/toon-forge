// hybrid-lab — the 2.5D signature look in one scene: a flat cut-out puppet standing inside the lit office set,
// waving and talking with word-timed caption cards. Verifies hybrid.tsx end to end: textures, layout, billboard,
// contact shadow, head swaps, caption pops. 8 s at 30 fps, 1080x1920.
import React from 'react';
import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame } from 'remotion';
import { CameraRig, Stage3D } from '../lib/three';
import { ToonLights, blinkAt } from '../lib/toon';
import { CeilingPanel, CityBackdrop, ContactShade, Laptop, Mug, OfficeDesk, Papers, PenCup, PottedPlant, RoomShell, SunPatch, WindowWall, BookStack, FilingCabinet } from '../lib/props';
import { FilmFinish } from '../lib/fx';
import { HybridPuppet } from '../lib/hybrid';
import { WordCaptions, WordCard } from '../lib/story';
import { FLAT_REST, flatIdle } from '../lib/flat';
import { CutRig } from '../lib/cutout';
import rig from './boy.rig.json';

const R = (d: number) => (d * Math.PI) / 180;
export const HYBRID_TOTAL = 240;
const DTOP = 0.765;

// demo cards the way scripts/captions.py would write them (here written by hand: no voiceover in a lab scene)
const CARDS: WordCard[] = [
  { text: 'เคยรู้ไหม', start: 2.2, end: 3.1 },
  { text: 'ว่าข้างใน', start: 3.15, end: 4.0 },
  { text: 'โต๊ะนี้', start: 4.05, end: 4.7, stress: true },
  { text: 'มีอะไรซ่อน', start: 4.75, end: 5.5 },
  { text: 'อยู่?', start: 5.55, end: 6.1, stress: true },
];

export const HybridLab: React.FC = () => {
  const f = useCurrentFrame(), abs = f;
  const t = f / 30;
  // acting line: he thinks first — eyes narrow 4 frames before the hand rises, holds the wave, then talks
  const waveIn = interpolate(abs, [70, 92], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const waveOut = interpolate(abs, [128, 142], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const wave = waveIn * (1 - waveOut);
  const think = interpolate(abs, [64, 70], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const talking = abs > 66 && abs < 186;
  const pose = {
    ...flatIdle(FLAT_REST, abs * 0.5),
    bob: flatIdle(FLAT_REST, abs * 0.5).bob * (1 - wave * 0.6),
    shR: 10 + wave * 132, elR: 6 + wave * 26,
    head: 3 * Math.sin(abs * 0.09) + think * 5,
    lean: 2 + wave * -3,
  };
  const blink = blinkAt(abs, 5);
  const mouthOpen = talking && (abs % 9) < 4;
  const swap: Record<string, string | undefined> = {};
  if (blink > 0.5 && rig.parts.headBlink) swap.head = 'headBlink';
  else if (mouthOpen && rig.parts.headTalk) swap.head = 'headTalk';

  const camZ = interpolate(abs, [0, HYBRID_TOTAL], [4.4, 3.3], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin) });
  return (
    <AbsoluteFill style={{ background: '#D6AC9E' }}>
      <Stage3D tone="none" background="#D6AC9E" fov={40}>
        <CameraRig position={[0.1, 1.7, camZ]} target={[0, 1.15, -1.8]} />
        <ToonLights from={[4.5, 6, 5]} key_={1.3} color="#FFE7C4" sky="#FFF0DC" ground="#8A6A58" fill={1.3} area={9} />
        <directionalLight position={[-1.5, 2.8, 6]} intensity={1.7} color="#E8EEFF" />
        <RoomShell wall="#D6AC9E" floor="#B08163" back={false} position={[0, 0, 0.4]} />
        <WindowWall w={6.6} cols={4} rows={2} position={[0, 0, -3.1]} />
        <CityBackdrop position={[0, 0, -8.6]} width={26} />
        <CeilingPanel position={[-1.2, 3.295, -0.6]} light />
        <SunPatch position={[-0.7, 0.005, -1.2]} opacity={0.17} />
        <OfficeDesk position={[1.35, 0, -1.15]} w={1.75} rotation={[0, R(-4), 0]} />
        <group position={[1.35, DTOP, -1.3]}><BookStack n={7} seed={5} /></group>
        <Laptop position={[1.05, DTOP, -0.95]} rotation={[0, R(-20), 0]} open={72} screen="#4E6E9E" glow={0.9} />
        <Mug position={[1.9, DTOP, -0.9]} />
        <PenCup position={[1.75, DTOP, -1.45]} />
        <Papers position={[1.5, DTOP, -0.75]} rotation={[0, R(8), 0]} />
        <FilingCabinet position={[2.6, 0, -0.9]} />
        <PottedPlant position={[-2.2, 0, -2.4]} scale={1.15} />
        <ContactShade position={[1.4, 0, -1.1]} size={[2.6, 1.4]} />
        <HybridPuppet rig={rig as unknown as CutRig} position={[-0.3, 0, -0.6]} height={1.6} pose={pose} swap={swap} shadow={0.34} billboard />
      </Stage3D>
      <WordCaptions cards={CARDS} />
      <FilmFinish vignette={0.3} grain={0.05} />
    </AbsoluteFill>
  );
};
