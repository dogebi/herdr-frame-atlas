"""챕터별 '구조 포스터' SVG 도해.

작은 카드(약 620px)에서도 읽히도록 큰 활자와 굵은 블록으로 그린다.
원본 픽셀을 흉내내지 않고, 그 장면에서 확인한 구조·명령·이름만 벡터로 다시 그린다.
"""
import os

W, H = 1200, 675
BG = "#0c1113"
BLOCK = "#121b1e"
LINE = "#2d3d40"
TEXT = "#e3ece9"
MUTED = "#8298a0"
ACCENT = "#7ed3c2"
WARM = "#e2a86a"
COOL = "#9fb8e2"
ALERT = "#d9706a"
MONO = "'SF Mono',SFMono-Regular,ui-monospace,Menlo,Consolas,monospace"
SANS = "system-ui,-apple-system,'Malgun Gothic','Apple SD Gothic Neo',sans-serif"

parts = []


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def T(x, y, s, size=17, fill=TEXT, anchor="start", weight=400, font=MONO, ls=0, op=None):
    a = (f'<text x="{x}" y="{y}" font-family="{font}" font-size="{size}" fill="{fill}" '
         f'text-anchor="{anchor}" font-weight="{weight}" letter-spacing="{ls}"')
    if op is not None:
        a += f' opacity="{op}"'
    return a + f">{esc(s)}</text>"


def R(x, y, w, h, fill="none", stroke=LINE, r=8, op=None, dash=None):
    a = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"'
    if stroke:
        a += f' stroke="{stroke}" stroke-width="1.4"'
    if op is not None:
        a += f' opacity="{op}"'
    if dash:
        a += f' stroke-dasharray="{dash}"'
    return a + "/>"


def block(x, y, w, h, label, lines, accent=ACCENT, sub=None, badge=None):
    """블록: 좌상단 라벨, 그 아래 짧은 줄들(문자열 또는 ('bar', 비율))."""
    g = [R(x, y, w, h, BLOCK, LINE, 10),
         f'<rect x="{x}" y="{y}" width="4" height="{h}" rx="2" fill="{accent}" opacity=".85"/>',
         T(x + 20, y + 36, label, 22, accent, weight=600, font=SANS)]
    if sub:
        g.append(T(x + w - 20, y + 36, sub, 14, MUTED, anchor="end"))
    if badge:
        bw = 16 + len(badge) * 9
        g.append(R(x + w - bw - 18, y + 16, bw, 26, accent, None, 13, op=.16))
        g.append(T(x + w - bw / 2 - 18, y + 34, badge, 13, accent, anchor="middle"))
    cy = y + 74
    for ln in lines:
        if ln[0] == "bar":
            wid = (w - 44) * ln[1]
            g.append(f'<rect x="{x + 20}" y="{cy - 12}" width="{wid}" height="9" rx="4.5" '
                     f'fill="{MUTED}" opacity=".34"/>')
            cy += 26
        elif ln[0] == "gap":
            cy += ln[1]
        elif ln[0] == "cmd":
            g.append(T(x + 20, cy + 2, "$ " + ln[1], 16, accent))
            cy += 28
        elif ln[0] == "muted":
            g.append(T(x + 20, cy + 2, ln[1], 15, MUTED))
            cy += 26
        else:
            g.append(T(x + 20, cy + 2, ln[1], 17, TEXT))
            cy += 30
        if cy > y + h - 16:
            break
    return "".join(g)


def frame_bg():
    return R(0, 0, W, H, BG, None, 0)


def header(no, title, sub):
    g = [T(52, 62, f"{no} / CHAPTER", 14, ACCENT, ls=2.4, weight=600),
         T(52, 108, title, 34, TEXT, weight=700, font=SANS)]
    if sub:
        g.append(T(52, 140, sub, 16, MUTED, font=SANS))
    return "".join(g)


def footer(s):
    return T(52, H - 34, s, 13, MUTED, ls=1.2)


def wrap(body, title, desc):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d" '
            'role="img" aria-label="%s"><title>%s</title><desc>%s</desc>'
            % (W, H, W, H, esc(title), esc(title), esc(desc)) + body + "</svg>")


def make(no, title, sub, body, label):
    parts.append(wrap(frame_bg() + header(no, title, sub) + body + footer(label),
                      f"{no}장 SVG 도해 · {title}", label))


# 01 ---------------------------------------------------------------- 소개
body = [
    block(52, 180, 520, 380, "Claude Code", [
        ("muted", "Opus 5.5 · high effort"),
        ("cmd", "주식 차트 모니터링 사이트 만들어줘"),
        ("gap", 4),
        ("bar", .86), ("bar", .70), ("bar", .52),
        ("gap", 10),
        ("muted", "세 기능: 시세 · 알림 · 차트"),
        ("bar", .64),
    ], WARM, sub="왼쪽 페인"),
    block(628, 180, 520, 380, "OpenAI Codex", [
        ("muted", "v0.165.0 · YOLO mode"),
        ("cmd", "herdr agent start opus-a --kind claude"),
        ("cmd", "herdr agent prompt opus-a \"...\""),
        ("gap", 6),
        ("muted", "두 개의 에이전트를 한 화면에서"),
        ("bar", .9), ("bar", .58),
    ], ACCENT, sub="오른쪽 페인"),
    T(52, 600, "“여러 AI 에이전트를 효율적으로 오케스트레이션 하고 싶다”", 20, TEXT, font=SANS),
    T(52, 628, "창을 여러 개 켜고 일을 배정하던 일을, 한 터미널 안으로 옮기는 이야기.", 15, MUTED, font=SANS),
]
make(1, "창을 여러 개 켜는 일부터 줄이자", "두 에이전트를 나란히 — 페인 분할의 기본형", "".join(body),
     "SVG 도해 · 재구성")

# 02 ---------------------------------------------------------------- 설치
body = [
    block(52, 180, 690, 300, "설치 — 한 줄", [
        ("cmd", "curl -fsSL https://herdr.dev/install.sh | sh"),
        ("cmd", "powershell -ExecutionPolicy Bypass -c \"irm .../install.ps1 | iex\""),
        ("gap", 8),
        ("muted", "Homebrew · mise · Nix · 수동 다운로드도 같은 페이지에"),
        ("muted", "Latest 0.9.5 (macOS / Linux / Windows)"),
    ], ACCENT, sub="herdr.dev"),
    block(770, 180, 378, 300, "첫 화면", [
        ("muted", "사이드바 · 메인 페인"),
        ("bar", .9), ("bar", .7), ("bar", .84), ("bar", .5),
    ], COOL, sub="3가지만 알면 된다"),
    T(52, 540, "사이드바(머신·워크스페이스·에이전트) + 메인 페인 + 왼쪽 아래 New", 19, TEXT, font=SANS),
    T(52, 570, "탭 이름은 우클릭으로 바꾸고, 실행은 터미널에서 herdr.", 15, MUTED, font=SANS),
]
make(2, "설치: herdr.dev 한 줄", "터미널 엔진은 Ghostty 권장", "".join(body), "SVG 도해 · 재구성")

# 03 ---------------------------------------------------------------- 분할
pw, ph = 520, 190
body = [
    block(52, 180, pw, ph, "Claude Code", [("muted", "Opus 5.5"), ("bar", .8), ("bar", .5)], WARM),
    block(600, 180, pw, ph, "OpenAI Codex", [("muted", "GPT-6 · YOLO"), ("bar", .7), ("bar", .45)], ACCENT),
    block(52, 392, pw, ph, "zsh", [("cmd", "git status -sb"), ("muted", "## main...origin/main")], MUTED),
    block(600, 392, pw, ph, "zsh", [("cmd", "ls"), ("bar", .4)], MUTED),
    R(300, 250, 320, 250, "#0f1c1e", ACCENT, 10, op=.96),
    T(322, 284, "우클릭 메뉴", 15, ACCENT, weight=600, font=SANS),
    T(322, 316, "Rename pane", 15, TEXT), T(322, 344, "Split right", 15, ACCENT),
    T(322, 372, "Split down", 15, TEXT), T(322, 400, "Zoom", 15, TEXT),
    T(322, 428, "Close pane", 15, TEXT),
    T(52, 612, "Ctrl-B → V 세로 분할 · Ctrl-B → - 가로 분할 · Ctrl-B → Z 줌", 18, TEXT),
]
make(3, "분할과 상태", "4분할 + 스플릿 메뉴 + 에이전트 상태 표시", "".join(body), "SVG 도해 · 재구성")

# 04 ---------------------------------------------------------------- 워크트리
body = [
    block(52, 180, 330, 400, "사이드바", [
        ("muted", "MACHINES — Local, Company Mac"),
        ("gap", 6),
        ("muted", "WORKSPACES"),
        ("bar", .8), ("bar", .62),
        ("muted", "feature/update  ← 새로 등록"),
        ("bar", .55), ("bar", .44),
    ], ACCENT, badge="NEW"),
    block(410, 180, 738, 190, "워크트리 생성 요청", [
        ("cmd", "\"피처-업데이트 워크트리를 생성하고 워크스페이스에 등록해 줘\""),
    ], WARM),
    block(410, 392, 738, 188, "허더 스킬이 실행", [
        ("cmd", "git worktree add ../feature-update -b feature/update"),
        ("cmd", "herdr workspace create --path ../feature-update"),
        ("muted", "→ 같은 탭에 페인만 붙이고 싶으면: \"오른쪽에 코덱스로 페인 생성\""),
    ], ACCENT),
    T(52, 620, "워크트리 = 브랜치 단위 작업장 · 워크스페이스 = 사이드바 그룹 · 탭 = 그 안의 독립 화면", 17, TEXT),
]
make(4, "워크트리와 워크스페이스", "git worktree를 사이드바 그룹으로", "".join(body), "SVG 도해 · 재구성")

# 05 ---------------------------------------------------------------- AI가 실행
body = [
    block(52, 180, 500, 400, "메인 · Codex", [
        ("muted", "대화 컨텍스트는 여기 남는다"),
        ("gap", 8),
        ("cmd", "herdr agent start stock-opus"),
        ("cmd", "  --kind claude --model opus-5-5"),
        ("cmd", "herdr agent prompt stock-opus \"...\""),
        ("cmd", "herdr agent read stock-opus --lines 65"),
    ], ACCENT, sub="요청과 보고"),
    block(580, 180, 568, 400, "새 패널 · Opus 5.5", [
        ("muted", "바이패스 권한으로 실행"),
        ("gap", 8),
        ("bar", .9), ("bar", .72),
        ("gap", 10),
        ("muted", "1. 실시간 시세"),
        ("muted", "2. 차트 오버레이"),
        ("muted", "3. 알림 규칙"),
    ], WARM, sub="작업은 여기서"),
    T(52, 612, "패널 생성 → 모델 선택 → 권한 모드 → 프롬프트까지 한 문장으로.", 18, TEXT),
]
make(5, "AI가 다른 에이전트를 부른다", "메타프롬프팅까지 자동", "".join(body), "SVG 도해 · 재구성")

# 06 ---------------------------------------------------------------- 병렬
body = []
labels = [("컨셉 1", "Opus 5.5", WARM), ("컨셉 2", "Codex", ACCENT), ("컨셉 3", "Opus 5.5", COOL)]
for i, (lab, model, col) in enumerate(labels):
    body.append(block(52 + i * 372, 180, 340, 380, lab, [
        ("muted", model),
        ("gap", 8),
        ("bar", .9), ("bar", .66),
        ("gap", 10),
        ("muted", "독립 워크트리에서 작업"),
        ("bar", .74),
    ], col, sub="동시 실행"))
body.append(T(52, 604, "\"오퍼스 5.5 세 개를 만들어서 각 컨셉을 동시에 작업해 줘\"", 19, TEXT, font=SANS))
body.append(T(52, 632, "모델·추론 강도를 다르게 섞고, 마음에 드는 결과만 머지한다.", 15, MUTED, font=SANS))
make(6, "같은 요청을 세 모델에", "병렬 실행 · 결과 비교 · 선택 머지", "".join(body), "SVG 도해 · 재구성")

# 07 ---------------------------------------------------------------- 원격 등록
rows = [("Company Mac", "jihochoi@100.74.177.36", "default", "active"),
        ("Local", "this mac", "default", "active")]
body = [block(52, 180, 1096, 236, "herdr machine list", [
    ("muted", "등록된 머신 2대 · 세션 default · 상태 active"),
], ACCENT),
    R(72, 276, 1056, 112, "#0f1719", LINE, 8)]
colx = [92, 400, 800, 980]
for i, h in enumerate(["이름", "SSH 주소", "세션", "상태"]):
    body.append(T(colx[i], 306, h, 13, MUTED, ls=1.4))
for i, (name, ip, sess, st) in enumerate(rows):
    yy = 344 + i * 32
    body.append(f'<circle cx="{100}" cy="{yy - 6}" r="5" fill="#7ed3a2"/>')
    body.append(T(116, yy, name, 17, TEXT))
    body.append(T(colx[1], yy, ip, 16, "#b9c7c4"))
    body.append(T(colx[2], yy, sess, 16, "#b9c7c4"))
    body.append(T(colx[3], yy, st, 16, ACCENT))
body.append(block(52, 436, 1096, 160, "등록 방법", [
    ("muted", "같은 와이파이·랜이면 자동으로 잡힌다 → \"머신스에 컴퓨터 전부 등록해 줘\""),
    ("muted", "등록된 머신에서 New → 그 컴퓨터의 터미널이 열린다"),
    ("muted", "개수 제한 없음 · 프롬프트는 원격 CPU/GPU에서 처리"),
], WARM))
body.append(T(52, 616, "SSH를 직접 치지 않고 머신 등록으로 접근한다.", 18, TEXT))
make(7, "원격 컴퓨터 등록", "같은 네트워크의 맥을 머신으로", "".join(body), "SVG 도해 · 재구성")

# 08 ---------------------------------------------------------------- 로컬+원격
body = []
for i, (tag, host, col) in enumerate([("LOCAL", "this mac", ACCENT),
                                     ("REMOTE", "Company Mac", COOL),
                                     ("REMOTE", "Company Mac", COOL)]):
    body.append(block(52 + i * 372, 180, 340, 330, tag, [
        ("muted", host),
        ("gap", 8),
        ("cmd", "herdr agent start race-" + ["gravity", "downhill", "neon"][i]),
        ("cmd", "  --kind claude --pane w1:p%d" % (i + 3)),
        ("gap", 10),
        ("bar", .8), ("bar", .52),
    ], col, sub=f"패널 {i + 1}"))
body.append(T(52, 560, "\"하나는 로컬, 두 개는 Company Mac에서 실행해서 3가지 컨셉 구현해 줘\"", 19, TEXT, font=SANS))
body.append(T(52, 592, "한 탭 안에서 로컬 1 + 원격 2가 동시에 — 데이터·CPU·GPU는 각 머신에서.", 15, MUTED, font=SANS))
make(8, "로컬 1 + 원격 2", "한 탭에서 로컬과 원격을 함께", "".join(body), "SVG 도해 · 재구성")

# 09 ---------------------------------------------------------------- tailscale
body = [
    block(52, 180, 470, 340, "Tailnet", [
        ("muted", "3 devices"),
        ("gap", 8),
        ("muted", "● jihoi-macbook-pro 100.74.177.36"),
        ("muted", "● company-mac-mini 100.101.42.9"),
        ("muted", "○ window-desktop 100.88.13.7"),
        ("gap", 10),
        ("muted", "연결은 필요할 때만 켠다"),
    ], ACCENT, sub="무료 티어"),
    block(550, 180, 598, 340, "어디서든 herdr", [
        ("cmd", "herdr"),
        ("muted", "→ Company Mac의 에이전트가 같은 목록에 보인다"),
        ("gap", 8),
        ("bar", .9), ("bar", .68), ("bar", .44),
    ], COOL, sub="카페 · 회사"),
    T(52, 590, "VPN으로 같은 네트워크처럼 묶으면 원격 머신이 로컬처럼 붙는다.", 18, TEXT),
]
make(9, "Tailscale로 외부 연결", "다른 와이파이에서도 같은 동네로", "".join(body), "SVG 도해 · 재구성")

os.makedirs("/mnt/d/dev/video-atlas-1Alb/site/svg", exist_ok=True)
for i, s in enumerate(parts, 1):
    p = f"/mnt/d/dev/video-atlas-1Alb/site/svg/ch{i:02d}.svg"
    open(p, "w", encoding="utf-8").write(s)
    print(p, len(s))
