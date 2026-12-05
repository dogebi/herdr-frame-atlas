"""프레임/OCR/자막을 합쳐 data.js를 만든다.

입력: fw/all(1초 프레임), fw/ocr(프레임별 OCR JSON), fw/transcript.json, fw/key_meta.json
출력: site/data.js
"""
import json, os, re

import sys
FW = sys.argv[1] if len(sys.argv) > 1 else "work"
META = sys.argv[2] if len(sys.argv) > 2 else "scripts/key_meta.json"
OUT = sys.argv[3] if len(sys.argv) > 3 else "data.js"

sel = json.load(open(f"{FW}/selected.json"))
transcript = json.load(open(f"{FW}/transcript.json"))
meta = json.load(open(META))

CH = meta["chapters"]          # [{start,end,kind,title,point,screen,steps,do}]
DUR = meta["duration"]

def sub_at(t):
    # 해당 시점을 덮는 자막, 없으면 직전 자막
    best = ""
    for s in transcript:
        if s["t"] <= t + 0.01:
            best = s["t"] and s["s"] or s["s"]
        else:
            break
    return best

def chapter_at(t):
    for i, c in enumerate(CH):
        if c["start"] <= t < c["end"] or (i == len(CH) - 1 and t >= c["start"]):
            return i
    return 0

def clean_ocr(lines):
    keep = []
    for l in lines:
        if l["c"] < 0.45:
            continue
        y, x = l["y"], l["x"]
        if y > 930:                      # 하단 자막 바
            continue
        if y > 740 and x > 1560:         # 우하단 얼굴 카메라
            continue
        txt = re.sub(r"\s+", " ", l["t"]).strip()
        if len(txt) < 2:
            continue
        keep.append((round(y / 10), x, txt))
    keep.sort(key=lambda r: (r[0], r[1]))
    out, prev = [], None
    for _, _, txt in keep:
        if txt == prev:
            continue
        out.append(txt)
        prev = txt
    return "\n".join(out)

frames = []
missing = []
for item in sel:
    t = item["t"]
    if t >= DUR:
        continue
    path = f"{FW}/ocr/f_{t:04d}.json"
    if os.path.exists(path):
        ocr = clean_ocr(json.load(open(path)))
    else:
        ocr = ""
        missing.append(t)
    frames.append({"t": t, "c": chapter_at(t), "s": sub_at(t), "o": ocr})

# 챕터별 프레임 수
for i, c in enumerate(CH):
    c["frames"] = sum(1 for f in frames if f["c"] == i)

data = {
    "video": meta["video"],
    "chapters": [{k: c[k] for k in ("start", "end", "kind", "title", "point", "screen", "steps", "do", "frames")} for c in CH],
    "frames": frames,
    "subs": [{"t": s["t"], "s": s["s"]} for s in transcript],
}
js = "window.ATLAS = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
open(OUT, "w", encoding="utf-8").write(js)

print("frames", len(frames), "subs", len(data["subs"]), "missing ocr", len(missing))
print("data.js bytes", len(js))
print("ocr lines", sum(f["o"].count("\n") + 1 for f in frames if f["o"]))
print("chapters", [(c["start"], c["end"], c["frames"]) for c in data["chapters"]])
