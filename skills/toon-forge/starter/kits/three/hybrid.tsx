// hybrid.tsx — flat 2D cut-out puppets standing INSIDE the lit 3D set. This is the 2.5D signature look:
// deliberately simple flat characters in deliberately rich lit worlds. Rules that make it work:
//   - parts are textured planes with meshBasicMaterial: the set lights never shade them, ever
//   - a soft contact shadow under the feet is what makes the character stand on the floor instead of floating
//   - the puppet faces the camera (billboard yaw) — the format never shows a flat character edge-on
//   - inside the puppet, parts get tiny z offsets in draw order so joints overlap correctly at any yaw
// Needs: lib/cutout + lib/flat (in every project) and a rig with part pictures (scripts/cutout.py, or a rig JSON
// with embedded `src` data URIs). Drive it with the same FlatPose helpers as CutoutPuppet: flatPose, flatWalk,
// flatStride, flatJump, flatIdle — the layout math IS the same function, so the motion matches the 2D puppets.
//
//   import rig from './boy.rig.json';
//   <HybridPuppet rig={rig as CutRig} position={[0.4, 0, -1.6]} height={1.1} pose={flatPose('wave')} billboard />
import React from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { cancelRender, continueRender, delayRender } from 'remotion';
import { cutoutLayout, cutSrc, CutRig, CUT_ORDER } from './cutout';
import { FLAT_REST, FlatPose } from './flat';

type P2 = [number, number];
type M = [number, number, number, number, number, number];
const applyM = (m: M, x: number, y: number): P2 => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const mulM = (m: M, n: M): M => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const trM = (x: number, y: number): M => [1, 0, 0, 1, x, y];
const CUT_ORDER_FRONT = ['footL', 'footR', 'thighL', 'shinL', 'thighR', 'shinR', 'head', 'torso', 'handL', 'armUpperL', 'forearmL', 'handR', 'armUpperR', 'forearmR'];

/** Every part picture as a Three texture. Texture objects are created synchronously and fill in when the decode
 *  finishes; a delayRender handle gates the capture until every image is in, so no React state round-trip is
 *  involved at all (state updates race the capture in headless renders — this design avoids the race by not having state). */
const texCache = new Map<string, THREE.Texture>();
const useRigTextures = (rig: CutRig) => {
  const names = Object.keys(rig.parts).filter((n) => rig.parts[n].src || rig.parts[n].file).sort();
  const key = names.map((n) => n + ':' + (rig.parts[n].src ? 'd' + rig.parts[n].src!.length : rig.parts[n].file)).join('|');
  const tex = React.useMemo(() => Object.fromEntries(names.map((n) => {
    const url = cutSrc(rig, n);
    let t = texCache.get(url);
    if (!t) {
      t = new THREE.TextureLoader().load(url);
      t.colorSpace = THREE.SRGBColorSpace;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.anisotropy = 4;
      texCache.set(url, t);
    }
    return [n, t];
  })), [key]) as Record<string, THREE.Texture>;
  React.useEffect(() => {
    const h = delayRender('hybrid parts');
    const id = setInterval(() => {
      if (names.every((n) => (tex[n].image as { width?: number } | undefined)?.width)) {
        clearInterval(id);
        continueRender(h);
      }
    }, 40);
    const timeout = setTimeout(() => { clearInterval(id); continueRender(h); }, 15000); // never trap a render
    return () => { clearInterval(id); clearTimeout(timeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return tex;
};

/** A quad shaped by the part's 2D layout matrix — shear included, so legs foreshorten exactly like the SVG puppet. */
const usePartGeometry = (w: number, h: number, m: M, k: number) => {
  const key = m.map((v) => v.toFixed(3)).join(',') + '|' + w + '|' + h + '|' + k;
  return React.useMemo(() => {
    // plane layout like PlaneGeometry: tl, tr, bl, br — puppet pixels are y-down, the world is y-up
    const tl = applyM(m, 0, 0), tr = applyM(m, w, 0), bl = applyM(m, 0, h), br = applyM(m, w, h);
    const pos = new Float32Array([tl[0] * k, -tl[1] * k, 0, tr[0] * k, -tr[1] * k, 0, bl[0] * k, -bl[1] * k, 0, br[0] * k, -br[1] * k, 0]);
    const uv = new Float32Array([0, 1, 1, 1, 0, 0, 1, 0]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex([0, 2, 1, 2, 3, 1]);
    g.computeVertexNormals();
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
};

const PartMesh: React.FC<{ rig: CutRig; slot: string; name: string; m: M; k: number; z: number; tex: THREE.Texture; dim?: boolean; renderOrder: number }> =
  ({ rig, slot, name, m, k, z, tex, dim, renderOrder }) => {
    const q = rig.parts[name], base = rig.parts[slot];
    // a swapped drawing joins at its own pivot, like CutoutPuppet does
    const adj = mulM(m, trM(base.pivot[0] - q.pivot[0], base.pivot[1] - q.pivot[1]));
    const geo = usePartGeometry(q.w, q.h, adj, k);
    return (
      <mesh geometry={geo} position={[0, 0, z]} renderOrder={renderOrder}>
        <meshBasicMaterial map={tex} transparent alphaTest={0.04} side={THREE.DoubleSide} color={dim ? '#CFCFCF' : '#FFFFFF'} toneMapped={false} />
      </mesh>
    );
  };

export const HybridPuppet: React.FC<{
  rig: CutRig;
  /** world position of the ground point between the feet */
  position?: [number, number, number];
  /** standing height in world units — 1.0-1.2 reads right against the props library furniture */
  height?: number;
  pose?: Partial<FlatPose>;
  /** face the camera every frame (the format's default); pass rotationY for a fixed facing instead */
  billboard?: boolean;
  rotationY?: number;
  flip?: boolean;
  opacity?: number;
  swap?: Record<string, string | undefined>;
  /** contact shadow strength 0..1 — never 0 in a lit set, it is what grounds the character */
  shadow?: number;
}> = ({ rig, position = [0, 0, 0], height = 1.1, pose, billboard = true, rotationY = 0, flip, opacity = 1, swap = {}, shadow = 0.32 }) => {
  const p = { ...FLAT_REST, ...pose };
  const L = cutoutLayout(rig, p);
  const k = height / L.restHeight;
  const tex = useRigTextures(rig);
  const camera = useThree((st) => st.camera);
  const order = rig.order ?? (rig.view === 'side' ? CUT_ORDER : CUT_ORDER_FRONT);
  const pick = (n: string) => (swap[n] && rig.parts[swap[n]!] ? swap[n]! : (n === 'handL' || n === 'handR') && !(n in swap) && L.raised[n.slice(4)] && rig.parts[n + 'Palm'] ? n + 'Palm' : n);
  const yaw = billboard ? Math.atan2(camera.position.x - position[0], camera.position.z - position[2]) : rotationY;
  const far = rig.view === 'side' ? /L$/ : null;
  const w = rig.parts.torso.w * 1.5 * (1 - Math.min(0.6, (p.air * L.unit) / (L.restHeight * 0.8)));
  return (
    <group position={position}>
      {/* contact shadow: wider than the feet, softer when airborne — the detail that sells the hybrid look */}
      {shadow > 0 && (
        <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <circleGeometry args={[Math.max(0.09, (w * k) / 2.6), 24]} />
          <meshBasicMaterial color="#1A0E08" transparent opacity={shadow * (1 - Math.min(0.75, p.air * 0.5))} depthWrite={false} />
        </mesh>
      )}
      <group rotation={[0, yaw + (flip ? Math.PI : 0), 0]}>
        <group rotation={[0, 0, (-p.roll * Math.PI) / 180]} position={[0, 0, 0]} scale={[1, p.squash, 1]}>
          {order.map((slot, i) => {
            const name = pick(slot);
            if (!rig.parts[name] || !tex[name] || !L.m[slot]) return null;
            return <PartMesh key={slot} rig={rig} slot={slot} name={name} m={L.m[slot]} k={k} z={i * 0.0012} tex={tex[name]} dim={!!far && far.test(slot)} renderOrder={10 + i} />;
          })}
        </group>
      </group>
    </group>
  );
};
