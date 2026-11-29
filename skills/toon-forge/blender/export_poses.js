// export_poses.js — computes cutout puppet layouts in JS (the SAME math the Three.js hybrid uses) and writes
// poses.json for brender.py. Run: node export_poses.js rig.json out.json --fps 30 --frames 240 --script anim.json
// anim.json: [{ "frame": 0, "pose": {...}, "swap": {...} }, ...] — poses interpolate linearly between keys.
const fs = require('fs');
const path = require('path');

// --- minimal inline port of the matrix helpers (same math as cutout.tsx) ---
const mul = (A, B) => [A[0]*B[0]+A[2]*B[1], A[1]*B[0]+A[3]*B[1], A[0]*B[2]+A[2]*B[3], A[1]*B[2]+A[3]*B[3], A[0]*B[4]+A[2]*B[5]+A[4], A[1]*B[4]+A[3]*B[5]+A[5]];
const tr = (x, y) => [1,0,0,1,x,y];
const rot = (d) => { const r=d*Math.PI/180, c=Math.cos(r), s=Math.sin(r); return [c,s,-s,c,0,0]; };
const sc = (x, y) => [x,0,0,y,0,0];
const at = (m, p) => [m[0]*p[0]+m[2]*p[1]+m[4], m[1]*p[0]+m[3]*p[1]+m[5]];
const cosd = (d) => Math.cos(d*Math.PI/180);
const sub = (a,b) => [a[0]-b[0], a[1]-b[1]];

const FLAT_REST = { bob:0, air:0, squash:1, lean:0, head:0, shL:0, shR:0, elL:0, elR:0, hipL:0, hipR:0, kneeL:0, kneeR:0, legL:0, legR:0, spread:0 };
const FLAT_LEG = 78;

function flatPlant() { return 0; } // plants only matter for stride walking; rest/wave poses pass bob directly

function cutoutLayout(rig, pose={}) {
  const p = { ...FLAT_REST, ...pose }, R = rig.parts, side = rig.view === 'side';
  const len = (n) => { const q=R[n]; return Math.hypot(q.end[0]-q.pivot[0], q.end[1]-q.pivot[1]); };
  const drop = (n) => R[n].h - R[n].pivot[1];
  const leg0 = Math.max(len('thighL')+len('shinL')+drop('footL'), len('thighR')+len('shinR')+drop('footR'));
  const unit = leg0 / FLAT_LEG, bent = !!(p.hipL||p.hipR||p.kneeL||p.kneeR);
  const fore = (d) => Math.max(0.3, Math.abs(cosd(d)));
  const reach = (S,h,k) => len('thigh'+S)*(side?cosd(h):fore(h)) + len('shin'+S)*(side?cosd(h-k):fore(h-k)) + drop('foot'+S);
  const extra = bent ? p.bob - Math.max(flatPlant(p.hipL,p.kneeL), flatPlant(p.hipR,p.kneeR)) : 0;
  const hipY = -(bent ? Math.max(reach('L',p.hipL,p.kneeL), reach('R',p.hipR,p.kneeR)) : leg0) - (extra + p.air)*unit;
  const T = R.torso, hipMid = [(T.hipL[0]+T.hipR[0])/2, (T.hipL[1]+T.hipR[1])/2];
  const body = mul(mul(tr(0,hipY), rot(p.lean)), tr(-hipMid[0],-hipMid[1]));
  const out = { torso: body };
  const place = (parent, socket, name, turn, sy=1) => {
    const m = mul(mul(mul(parent, tr(socket[0],socket[1])), rot(turn)), sc(1,sy));
    out[name] = mul(m, tr(-R[name].pivot[0],-R[name].pivot[1])); return out[name];
  };
  out.head = place(body, T.neck, 'head', p.head*0.9);
  for (const [S,s,sh,el] of [['L',-1,p.shL,p.elL],['R',1,p.shR,p.elR]]) {
    const up = place(body, T['shoulder'+S], 'armUpper'+S, side ? -sh : -s*sh);
    const fw = place(up, R['armUpper'+S].end, 'forearm'+S, side ? -el : -s*el);
    place(fw, R['forearm'+S].end, 'hand'+S, 0);
  }
  for (const [S,s,h,k,lift] of [['L',-1,p.hipL,p.kneeL,p.legL],['R',1,p.hipR,p.kneeR,p.legR]]) {
    const hip = at(body, T['hip'+S]), root = tr(hip[0]+s*p.spread*0.5*unit, hip[1]);
    const kb = bent ? 0 : lift*30, ht = h+kb*0.6, kt = k+kb;
    const thigh = side ? place(root,[0,0],'thigh'+S,-ht-s*p.spread*0.3) : place(root,[0,0],'thigh'+S,-s*p.spread*0.3,fore(ht));
    const shin = side ? place(thigh, R['thigh'+S].end,'shin'+S,kt) : place(mul(thigh,sc(1,1/fore(ht))),[R['thigh'+S].end[0], R['thigh'+S].pivot[1]+(R['thigh'+S].end[1]-R['thigh'+S].pivot[1])*fore(ht)],'shin'+S,0,fore(ht-kt));
    const ankle = at(shin, R['shin'+S].end);
    out['foot'+S] = mul(mul(tr(ankle[0],ankle[1]), rot(side?(kt-ht)*0.45:0)), tr(-R['foot'+S].pivot[0],-R['foot'+S].pivot[1]));
  }
  const restHeight = leg0 + Math.hypot(...sub(hipMid, T.neck)) + R.head.pivot[1];
  return { m: out, restHeight, unit, hipY };
}

const args = process.argv.slice(2);
const rigPath = args[0], outPath = args[1];
const fps = +(args[args.indexOf('--fps')+1] || 30);
const nframes = +(args[args.indexOf('--frames')+1] || 60);
const animPath = args.includes('--script') ? args[args.indexOf('--script')+1] : null;
const rig = JSON.parse(fs.readFileSync(rigPath, 'utf8'));
const keys = animPath ? JSON.parse(fs.readFileSync(animPath,'utf8')) : [{ frame: 0, pose: {} }];

const NUMS = ['bob','air','squash','lean','head','shL','shR','elL','elR','hipL','hipR','kneeL','kneeR','legL','legR','spread'];
function poseAt(f) {
  let a = keys[0], b = keys[keys.length-1];
  for (let i=0;i<keys.length;i++) { if (keys[i].frame<=f) a=keys[i]; if (keys[i].frame>=f) { b=keys[i]; break; } }
  const span = Math.max(1, b.frame-a.frame), t = Math.min(1, Math.max(0,(f-a.frame)/span));
  const pose = {};
  for (const n of NUMS) pose[n] = (a.pose?.[n]??0)*(1-t) + (b.pose?.[n]??0)*t;
  const swap = {};
  for (const k of keys) if (k.frame<=f && k.swap) Object.assign(swap, k.swap);
  return { pose, swap };
}

const probe = cutoutLayout(rig, {});
const frames = [];
for (let f=0; f<nframes; f++) {
  const { pose, swap } = poseAt(f);
  const L = cutoutLayout(rig, pose);
  const parts = {};
  for (const n of Object.keys(L.m)) {
    parts[n] = { m: L.m[n].map(v=>+v.toFixed(3)), img: swap[n] && rig.parts[swap[n]] ? swap[n] : n };
  }
  frames.push({ frame: f, parts, squash: pose.squash });
}
fs.writeFileSync(outPath, JSON.stringify({ fps, restHeight: probe.restHeight, frames }));
console.log('wrote', outPath, nframes, 'frames, restHeight', probe.restHeight.toFixed(1));
