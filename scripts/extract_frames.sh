#!/usr/bin/env bash
# 원본 영상 → 1초 프레임 → 2초 간격 선택 → 1024px WebP
# usage: bash extract_frames.sh source.webm work
set -euo pipefail
SRC="$1"; WORK="${2:-work}"
mkdir -p "$WORK/all" "$WORK/web"
ffmpeg -v error -i "$SRC" -vf fps=1 -q:v 3 "$WORK/all/f_%05d.jpg"
python3 - "$WORK" <<'PY'
import os, sys
work = sys.argv[1]
files = sorted(os.listdir(f"{work}/all"))
sel = [{"t": i - 1, "src": files[i - 1]} for i in range(1, len(files) + 1)]  # 1초 간격 · 빈 구간 0
import json; json.dump(sel, open(f"{work}/selected.json", "w"))
print("selected", len(sel), "frames")
PY
python3 - "$WORK" <<'PY'
import os, json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
work = sys.argv[1]
sel = json.load(open(f"{work}/selected.json"))
def run(item):
    dst = f"{work}/web/f_{item['t']:04d}.webp"
    if os.path.exists(dst):
        return
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{work}/all/{item['src']}",
                    "-vf", "scale=1024:-1", "-c:v", "libwebp", "-quality", "72",
                    "-preset", "photo", dst], check=True)
with ThreadPoolExecutor(max_workers=6) as ex:
    list(ex.map(run, sel))
print("webp done")
PY
