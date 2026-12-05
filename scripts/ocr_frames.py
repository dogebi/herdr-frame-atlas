import os, json, time, sys
from concurrent.futures import ProcessPoolExecutor

WORK = sys.argv[1] if len(sys.argv) > 1 else "work"
SRC = f"{WORK}/all"
OUT = f"{WORK}/ocr"
os.makedirs(OUT, exist_ok=True)
sel = json.load(open(f"{WORK}/selected.json"))
ENG = None

def init():
    global ENG
    from rapidocr_onnxruntime import RapidOCR
    ENG = RapidOCR(intra_op_num_threads=1)

def work(item):
    t = item["t"]
    dst = os.path.join(OUT, f"f_{t:04d}.json")
    if os.path.exists(dst):
        return 0
    res, _ = ENG(os.path.join(SRC, item["src"]))
    lines = []
    for box, text, conf in (res or []):
        ys = [p[1] for p in box]
        xs = [p[0] for p in box]
        lines.append({"y": round(sum(ys)/4, 1), "x": round(min(xs), 1),
                      "h": round(max(ys)-min(ys), 1), "t": text, "c": round(float(conf), 3)})
    with open(dst, "w") as f:
        json.dump(lines, f, ensure_ascii=False)
    return 1

if __name__ == "__main__":
    limit = int(sys.argv[2]) if len(sys.argv) > 2 else 0
    todo = [s for s in sel if not os.path.exists(os.path.join(OUT, f"f_{s['t']:04d}.json"))]
    if limit: todo = todo[:limit]
    t0 = time.time(); n = 0
    with ProcessPoolExecutor(max_workers=16, initializer=init) as ex:
        for r in ex.map(work, todo, chunksize=2): n += r
    print("done", n, "in", round(time.time()-t0, 1), "s")
