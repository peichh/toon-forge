#!/usr/bin/env bash
# Checks and installs everything toon-forge needs. Safe to re-run. Needs nothing from any other skill.
# Usage: bash setup.sh        (installs into ~/.toon-forge; set TOON_FORGE_HOME=/path to change)
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
HOME_DIR="${TOON_FORGE_HOME:-$HOME/.toon-forge}"
ok=1
need() { command -v "$1" >/dev/null 2>&1 || { echo "MISSING: $1 — $2"; ok=0; }; }
need node "install Node.js >= 20 (https://nodejs.org)"
need npm  "comes with Node.js"
need ffmpeg "Ubuntu: sudo apt-get install -y ffmpeg · macOS: brew install ffmpeg · Windows: winget install ffmpeg"
need curl "install curl"
need python3 "install Python 3"
if command -v node >/dev/null 2>&1; then
  major=$(node -p 'process.versions.node.split(".")[0]')
  [ "$major" -ge 20 ] || { echo "MISSING: Node.js >= 20 (found $(node -v))"; ok=0; }
fi
[ "$ok" = 1 ] || { echo "Install the missing tools above, then re-run."; exit 1; }

W="$HOME_DIR/workspace"; mkdir -p "$W" "$HOME_DIR/fonts/prompt"
cp "$HERE/../template/package.json" "$HERE/../template/tsconfig.json" "$HERE/../template/remotion.config.ts" "$W/"
if [ -d "$W/node_modules/remotion" ]; then echo "OK   Remotion packages"; else
  (cd "$W" && npm install --no-audit --no-fund --loglevel=error) && echo "NEW  Remotion packages" || { echo "FAIL npm install in $W"; ok=0; }
fi
(cd "$W" && npx --yes remotion browser ensure >/dev/null 2>&1) && echo "OK   headless browser" || { echo "FAIL remotion browser ensure"; ok=0; }

for w in Light Medium Bold Black; do
  f="$HOME_DIR/fonts/prompt/Prompt-$w.ttf"
  [ -s "$f" ] || curl -sfL -o "$f" "https://github.com/google/fonts/raw/main/ofl/prompt/Prompt-$w.ttf" || { echo "FAIL font Prompt-$w"; ok=0; }
done
[ -s "$HOME_DIR/fonts/prompt/OFL.txt" ] || curl -sfL -o "$HOME_DIR/fonts/prompt/OFL.txt" https://github.com/google/fonts/raw/main/ofl/prompt/OFL.txt || true
echo "OK   Prompt Thai font"
echo "on demand: forge.py init installs @remotion/three + three only for 3D; scripts/thai-fonts.sh fetches other Thai fonts"
if python3 -c "import numpy" 2>/dev/null; then echo "OK   numpy"; else
  (python3 -m pip install -q numpy 2>/dev/null || python3 -m pip install -q --user --break-system-packages numpy 2>/dev/null) && echo "NEW  numpy" \
    || echo "optional: pip install numpy (scripts/styleref.py and charref.py: style and characters from a reference image)"
fi
[ "$ok" = 1 ] && echo "READY: $HOME_DIR" || { echo "Setup finished with errors (see FAIL lines)."; exit 1; }
