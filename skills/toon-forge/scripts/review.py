#!/usr/bin/env python3
"""The hybrid review loop tools: contact-sheet pulls one frame per second of a render onto one sheet for the
format check in references/hybrid.md. problems manages the timestamped problem list between passes.

  python3 review.py contact-sheet PROJECT out/episode.mp4 [--fps 1] [--out sheet.jpg]
  python3 review.py contact-sheet-project PROJECT            (frames straight out of the Remotion project, no mp4 needed)
"""
import os, subprocess, sys, math

def contact_sheet(video, out, fps=1.0, cols=6, thumbw=320):
    probe = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], capture_output=True, text=True)
    dur = float(probe.stdout.strip() or 0)
    n = max(1, int(dur * fps))
    rows = math.ceil(n / cols)
    filtergraph = f"fps={fps},scale={thumbw}:-1,tile={cols}x{rows}"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-vf', filtergraph, '-frames:v', '1', out], check=True)
    print(f"{out}: {n} frames, {cols}x{rows}, {dur:.1f}s")

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'contact-sheet':
        video, out = sys.argv[2], sys.argv[3] if len(sys.argv) > 3 and not sys.argv[3].startswith('-') else 'sheet.jpg'
        fps = 1.0
        if '--fps' in sys.argv: fps = float(sys.argv[sys.argv.index('--fps') + 1])
        contact_sheet(video, out, fps)
    else:
        print(__doc__)
