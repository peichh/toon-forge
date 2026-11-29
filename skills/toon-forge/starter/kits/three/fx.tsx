// fx.tsx — cinematic finishing for the toon look, GPU-safe edition.
// NOTE: real depth of field/bloom via @react-three/postprocessing renders BLACK in headless software WebGL
// (swangle, the only GL that works GPU-less), so the finish is done as deterministic DOM overlays instead:
// vignette + animated-free film grain + soft top/bottom lens falloff. Drop <FilmFinish/> once at the composition
// root, OUTSIDE the Stage3D canvas. If you render on a GPU machine you can still add real postprocessing inside
// the canvas — it is not part of the kit because it must never silently black out a headless render.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';

const grainSvg = (seed: number) => {
  const sf = seed % 3; // three deterministic tile variants, switched per frame for a live-grain feel
  return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='${sf + 2}'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='240' height='240' filter='url(%23n)'/%3E%3C/svg%3E")`;
};

export const FilmFinish: React.FC<{ vignette?: number; grain?: number; falloff?: number }> =
  ({ vignette = 0.3, grain = 0.05, falloff = 0.1 }) => {
    const f = useCurrentFrame();
    return (
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        {/* lens falloff: gentle darkening at the frame edges, reads as a camera lens rather than a flat render */}
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse 72% 62% at 50% 46%, transparent 62%, rgba(20,8,20,' + vignette + ') 100%)' }} />
        {falloff > 0 && <AbsoluteFill style={{ background: `linear-gradient(to bottom, rgba(30,16,24,${falloff}) 0%, transparent 9%, transparent 91%, rgba(30,16,24,${falloff}) 100%)` }} />}
        {grain > 0 && <AbsoluteFill style={{ backgroundImage: grainSvg(f), opacity: grain, mixBlendMode: 'overlay' }} />}
      </AbsoluteFill>
    );
  };

// Backwards-compatible alias: the in-canvas DOF experiment is gone; ToonEffects now renders nothing inside the
// canvas (the finish lives in <FilmFinish/>). Kept so scenes that already reference it do not break.
export const ToonEffects: React.FC = () => null;
