// Cut-out puppets: a character made of separate pictures (head, torso, arm and leg pieces) cut from a parts sheet by
// scripts/cutout.py and turned at the joints. The art stays exactly as drawn; the motion is code. Same FlatPose as
// lib/flat and lib/slim, so flatPose(), flatWalk(), flatStride(), flatJump() and flatIdle() all drive it.
//   import rig from './boy.rig.json';   <CutoutPuppet rig={rig as CutRig} x={540} y={1500} height={900} pose={flatPose('wave')} />
// (x, y) is the ground point between the feet. A rig is one view: 'front' (legs foreshorten when they bend) or 'side'
// (legs swing). Use `flip` to face the other way and `swap` to show another drawing of a part (headBlink, headTalk).
// <CutoutActor rigs={{ front, side, back }} pose={{ ...flatStride(t), yaw }} /> picks the view from pose.yaw (0 front,
// 1 side, 2 back; dir=-1 faces left) and squeezes the figure as it passes from one view to the next.
import React from 'react';
import { cancelRender, continueRender, delayRender, staticFile } from 'remotion';
import { FLAT_LEG, FLAT_REST, FLAT_STRIDE, FlatPose, flatPlant } from './flat';

type P = [number, number];
export type CutPart = { w: number; h: number; pivot: P; file?: string; src?: string; end?: P; neck?: P; shoulderL?: P; shoulderR?: P; hipL?: P; hipR?: P };
export type CutRig = { view?: 'front' | 'side'; base?: string; parts: Record<string, CutPart>; order?: string[] };
/** Back to front. Put a name earlier to send that part behind. */
export const CUT_ORDER = ['footL', 'thighL', 'shinL', 'footR', 'thighR', 'shinR', 'handL', 'armUpperL', 'forearmL', 'head', 'torso', 'handR', 'armUpperR', 'forearmR']; // every view: the head is behind the torso, so the neck goes down inside the collar
const CUT_ORDER_FRONT = ['footL', 'footR', 'thighL', 'shinL', 'thighR', 'shinR', 'head', 'torso', 'handL', 'armUpperL', 'forearmL', 'handR', 'armUpperR', 'forearmR'];

type M = [number, number, number, number, number, number]; // a b c d e f: x' = a x + c y + e
const mul = (m: M, n: M): M => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const tr = (x: number, y: number): M => [1, 0, 0, 1, x, y];
const rot = (d: number): M => { const r = (d * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return [c, s, -s, c, 0, 0]; };
const sc = (x: number, y: number): M => [x, 0, 0, y, 0, 0];
const at = (m: M, p: P): P => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const cosd = (d: number) => Math.cos((d * Math.PI) / 180);

export const cutSrc = (rig: CutRig, name: string) => { const p = rig.parts[name]; return p.src ?? staticFile(`${rig.base}/${p.file}`); };

/** Where every part goes for a pose: matrices in the puppet's own pixels (origin = ground point), plus the joints for props. */
export const cutoutLayout = (rig: CutRig, pose: Partial<FlatPose> = {}) => {
  const p = { ...FLAT_REST, ...pose }, R = rig.parts, side = rig.view === 'side';
  const len = (n: string) => { const q = R[n]; return Math.hypot(q.end![0] - q.pivot[0], q.end![1] - q.pivot[1]); };
  const drop = (n: string) => R[n].h - R[n].pivot[1];
  const leg0 = Math.max(len('thighL') + len('shinL') + drop('footL'), len('thighR') + len('shinR') + drop('footR'));
  const unit = leg0 / FLAT_LEG, bent = !!(p.hipL || p.hipR || p.kneeL || p.kneeR);
  const fore = (d: number) => Math.max(0.3, Math.abs(cosd(d))); // front view: a leg turned toward the camera is drawn shorter, never gone
  const reach = (S: 'L' | 'R', h: number, k: number) => len('thigh' + S) * (side ? cosd(h) : fore(h)) + len('shin' + S) * (side ? cosd(h - k) : fore(h - k)) + drop('foot' + S);
  // the lower foot stays on the ground; bob beyond the pose's own plant, and air (FLAT units: 78 = one leg), lift the whole body
  // (with straight legs a bob would lift both feet off the floor, so it is left out: the standing leg keeps the body up)
  const extra = bent ? p.bob - Math.max(flatPlant(p.hipL, p.kneeL), flatPlant(p.hipR, p.kneeR)) : 0;
  const hipY = -(bent ? Math.max(reach('L', p.hipL, p.kneeL), reach('R', p.hipR, p.kneeR)) : leg0) - (extra + p.air) * unit;
  const T = R.torso, hipMid: P = [(T.hipL![0] + T.hipR![0]) / 2, (T.hipL![1] + T.hipR![1]) / 2];
  const body = mul(mul(tr(0, hipY), rot(p.lean)), tr(-hipMid[0], -hipMid[1])); // torso pixels → puppet
  const out: Record<string, M> = { torso: body };
  const place = (parent: M, socket: P, name: string, turn: number, sy = 1): M => {
    const m = mul(mul(mul(parent, tr(socket[0], socket[1])), rot(turn)), sc(1, sy));
    out[name] = mul(m, tr(-R[name].pivot[0], -R[name].pivot[1])); return out[name];
  };
  out.head = place(body, T.neck!, 'head', p.head * 0.9);
  const hands: Record<string, P> = {}, raised: Record<string, boolean> = {};
  for (const [S, s, sh, el] of [['L', -1, p.shL, p.elL], ['R', 1, p.shR, p.elR]] as const) {
    // side view: both arms swing toward where the body faces (+x)
    const up = place(body, T[`shoulder${S}`]!, 'armUpper' + S, side ? -sh : -s * sh);
    const fore = place(up, R['armUpper' + S].end!, 'forearm' + S, side ? -el : -s * el);
    const hand = place(fore, R['forearm' + S].end!, 'hand' + S, 0);
    hands[S] = at(hand, [R['hand' + S].pivot[0], R['hand' + S].h * 0.6]);
    const e = sub(at(fore, R['forearm' + S].end!), at(fore, R['forearm' + S].pivot)); raised[S] = e[1] < -0.25 * Math.hypot(e[0], e[1]);
  }
  for (const [S, s, h, k, lift] of [['L', -1, p.hipL, p.kneeL, p.legL], ['R', 1, p.hipR, p.kneeR, p.legR]] as const) {
    const hip = at(body, T[`hip${S}`]!), root = tr(hip[0] + s * p.spread * 0.5 * unit, hip[1]);
    const kb = bent ? 0 : lift * 30, ht = h + kb * 0.6, kt = k + kb; // a lifted foot bends the knee, like lib/slim
    const thigh = side ? place(root, [0, 0], 'thigh' + S, -ht - s * p.spread * 0.3) : place(root, [0, 0], 'thigh' + S, -s * p.spread * 0.3, fore(ht));
    const shin = side ? place(thigh, R['thigh' + S].end!, 'shin' + S, kt) : place(mul(thigh, sc(1, 1 / fore(ht))), [R['thigh' + S].end![0], R['thigh' + S].pivot[1] + (R['thigh' + S].end![1] - R['thigh' + S].pivot[1]) * fore(ht)], 'shin' + S, 0, fore(ht - kt));
    const ankle = at(shin, R['shin' + S].end!);
    out['foot' + S] = mul(mul(tr(ankle[0], ankle[1]), rot(side ? (kt - ht) * 0.45 : 0)), tr(-R['foot' + S].pivot[0], -R['foot' + S].pivot[1]));
  }
  const headTop = at(out.head, [R.head.w / 2, 0]);
  // stride: how far the body moves in one flatStride cycle so the planted foot stays put (the ankle swings on thigh + shin, not on the whole leg)
  const stride = (FLAT_STRIDE * Math.max(len('thighL') + len('shinL'), len('thighR') + len('shinR'))) / FLAT_LEG;
  return { m: out, hands, raised, hipY, unit, stride, restHeight: leg0 + Math.hypot(...sub(hipMid, T.neck!)) + R.head.pivot[1], headTop };
};

/** Loads the rig's pictures before the frame is drawn. */
const useCutImages = (rig: CutRig, names: string[]) => {
  const key = names.join(',');
  React.useEffect(() => {
    const h = delayRender('cutout parts ' + key); let live = true;
    Promise.all(names.map((n) => new Promise<void>((ok, no) => { const i = new Image(); i.onload = () => ok(); i.onerror = () => no(new Error('cutout part not found: ' + n)); i.src = cutSrc(rig, n); })))
      .then(() => live && continueRender(h)).catch((e) => cancelRender(e));
    return () => { live = false; continueRender(h); };
  }, [rig, key]);
};

export const CutoutPuppet: React.FC<{
  rig: CutRig; x: number; y: number; height?: number; pose?: Partial<FlatPose>; flip?: boolean; opacity?: number;
  /** Show another drawing in place of a part, joined at its own pivot: { head: 'headBlink' }. */
  swap?: Record<string, string | undefined>;
  /** Soft ground shadow, 0..1. */
  shadow?: number;
  /** Things in the hands: drawn in screen pixels at the hand position. */
  props?: { L?: (pos: P) => React.ReactNode; R?: (pos: P) => React.ReactNode };
}> = ({ rig, x, y, height = 800, pose, flip, opacity = 1, swap = {}, shadow = 0.18, props }) => {
  const p = { ...FLAT_REST, ...pose }, L = cutoutLayout(rig, p), k = height / L.restHeight;
  const order = rig.order ?? (rig.view === 'side' ? CUT_ORDER : CUT_ORDER_FRONT);
  // a hand held up shows its palm when the rig has one (handLPalm, handRPalm); `swap` still wins
  const pick = (n: string) => (swap[n] && rig.parts[swap[n]!] ? swap[n]! : (n === 'handL' || n === 'handR') && !(n in swap) && L.raised[n.slice(4)] && rig.parts[n + 'Palm'] ? n + 'Palm' : n);
  const shown = order.map((n) => [n, pick(n)] as const);
  const far = rig.view === 'side' ? /L$/ : null; // side view: the far arm and leg sit in shade
  useCutImages(rig, Object.keys(rig.parts).filter((n) => rig.parts[n].src || rig.parts[n].file));
  const w = rig.parts.torso.w * 1.5 * (1 - Math.min(0.6, (p.air * L.unit) / (L.restHeight * 0.8)));
  const world = (q: P): P => [x + (flip ? -1 : 1) * q[0] * k, y + q[1] * k];
  return (
    <g opacity={opacity}>
      {shadow > 0 ? <ellipse cx={x} cy={y} rx={(w * k) / 2} ry={w * k * 0.09} fill="#000" opacity={shadow} /> : null}
      <g transform={`translate(${x} ${y}) scale(${(flip ? -1 : 1) * k} ${k * p.squash})`}>
        <g transform={`rotate(${p.roll} 0 ${L.hipY})`}>
          {shown.map(([slot, name]) => {
            const q = rig.parts[name], base = rig.parts[slot], m = mul(L.m[slot], tr(base.pivot[0] - q.pivot[0], base.pivot[1] - q.pivot[1]));
            return <image key={slot} href={cutSrc(rig, name)} width={q.w} height={q.h} style={far && far.test(slot) ? { filter: 'brightness(0.84)' } : undefined} transform={`matrix(${m.map((v) => v.toFixed(4)).join(' ')})`} preserveAspectRatio="none" />;
          })}
        </g>
      </g>
      {props?.L ? props.L(world(L.hands.L)) : null}
      {props?.R ? props.R(world(L.hands.R)) : null}
    </g>
  );
};

export type CutRigs = { front: CutRig; side?: CutRig; back?: CutRig };
/** Which drawing set a yaw shows, and how far (0..1) the figure is squeezed while it passes to the next one. */
export const cutView = (yaw: number) => {
  const y = Math.max(0, Math.min(2, Math.abs(yaw))), view = y < 0.5 ? 'front' : y <= 1.5 ? 'side' : 'back';
  return { view, squeeze: Math.max(0, 1 - Math.min(Math.abs(y - 0.5), Math.abs(y - 1.5)) / 0.45) } as const;
};
/** One character with several views. Face and hand variants are named per view in `swap` like on CutoutPuppet;
 * names a view's rig does not have are ignored, so one swap object serves every view. */
export const CutoutActor: React.FC<Omit<React.ComponentProps<typeof CutoutPuppet>, 'rig' | 'flip'> & { rigs: CutRigs; dir?: 1 | -1 }> = ({ rigs, dir = 1, pose, x, y, ...rest }) => {
  const { view, squeeze } = cutView(pose?.yaw ?? 0), rig = rigs[view] ?? rigs.front, k = 1 - 0.5 * squeeze * squeeze; // narrowest (half width) on the frame the drawing changes
  // seen from behind, the arm and leg that were on screen left are on screen right
  const P = { ...FLAT_REST, ...pose };
  const q = view === 'back' && rigs.back ? { ...P, shL: P.shR, shR: P.shL, elL: P.elR, elR: P.elL, legL: P.legR, legR: P.legL, hipL: P.hipR, hipR: P.hipL, kneeL: P.kneeR, kneeR: P.kneeL, lean: -P.lean, head: -P.head } : pose;
  return (
    <g transform={`translate(${x} 0) scale(${k} 1) translate(${-x} 0)`}>
      <CutoutPuppet rig={rig} x={x} y={y} pose={q} flip={dir < 0} {...rest} />
    </g>
  );
};
