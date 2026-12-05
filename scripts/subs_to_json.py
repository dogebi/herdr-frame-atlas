"""유튜브 자동 자막(VTT) → work/transcript.json (굴림 중복 제거)"""
import re, sys, json

vtt, out = sys.argv[1], sys.argv[2]
raw = open(vtt, encoding="utf-8").read()

def ts(t):
    h, m, s = t.split(":")
    return int(h) * 3600 + int(m) * 60 + float(s)

cues = []
for block in re.split(r"\n\n+", raw):
    lines = [l for l in block.strip().split("\n") if l.strip()]
    ti = next((i for i, l in enumerate(lines) if "-->" in l), None)
    if ti is None:
        continue
    a, b = lines[ti].split("-->")
    txt = re.sub(r"<[^>]+>", "", " ".join(lines[ti + 1:])).strip()
    if txt:
        cues.append({"s": round(ts(a.strip().split()[0]), 2), "e": round(ts(b.strip().split()[0]), 2), "t": txt})

# 유튜브 자동 자막은 같은 문장을 굴리며 반복한다 → 새로 붙는 부분만 남긴다
out_rows = []
for c in cues:
    t = c["t"]
    if out_rows:
        prev = out_rows[-1]["s"]
        if t == prev:
            out_rows[-1]["s"] = t
            continue
        if t.startswith(prev[-60:]):
            t = t[len(prev[-60:]):].strip()
        elif prev.endswith(t):
            continue
    if t:
        out_rows.append({"s": c["s"], "t": t})
json.dump(out_rows, open(out, "w"), ensure_ascii=False, indent=0)
print("cues", len(out_rows))
