# toon-forge

Story-first, code-only 2D and 3D animation skill. From an idea to a finished animated film:

1. **Plot and structure**: premise, logline, beat sheet (`references/story.md`)
2. **Distinctive characters**: identity stack, originality rules, character sheet, line-up test (`references/character-identity.md`)
3. **Storyboard**: shot design, continuity, timing, a picture board before the full render (`references/storyboard.md`)
4. **Animation**: flat and slim 2D people, stickman, hand-drawn ink, 2.5D parallax, cel-shaded 3D characters and sets
5. **Looks**: thin ink + watercolour, gouache, pencil, crayon, cut-out, manga and more; anime in six genre styles;
   a style measured from reference images (`references/looks.md`, `references/anime.md`)
6. **Sound and render**: synthesized SFX, royalty-free music finder, Thai subtitles, scene-cached renders, QA

Everything is React/SVG/Three.js in [Remotion](https://www.remotion.dev) plus FFmpeg. No AI image or video
generators, no Blender. It needs no other skill.

## Install

Add this repository as a plugin, or copy `skills/toon-forge` into your agent's skills folder. Then:

```bash
bash skills/toon-forge/scripts/setup.sh        # Node >= 20, FFmpeg and Python 3 must be installed
python3 skills/toon-forge/scripts/forge.py init ~/videos/demo --example life-time
```

The agent instructions are in [`skills/toon-forge/SKILL.md`](skills/toon-forge/SKILL.md).

## Licence and credits

MIT. The animation kits and examples started in [motion-muse](https://github.com/peichh/motion-muse) and were split
out so this skill works alone. Remotion has its own licence (free for individuals and small teams; see remotion.dev).
Music found by `find-music.py` comes from Mixkit under the Mixkit licence; the Prompt font is under the SIL OFL.
