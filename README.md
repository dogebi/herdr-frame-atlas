# 허더 프레임 아틀라스 · Herdr Frame Atlas

코드팩토리의 「허더로 LLM 오케스트레이션 액기스 모음」(2026-10-29, 21:09)을 **1초 간격 1,269개 프레임(빈 구간 0)**으로 나누고, 프레임마다 **한국어 자막 + 화면 OCR 텍스트**를 붙여 다시 읽는 독립 분석 사이트입니다.

- 라이브: https://dogebi.github.io/herdr-frame-atlas/
- 원본: https://youtu.be/1AlbTXb8oPc
- 형제 사이트: https://dogebi.github.io/codex-video-atlas/

## 무엇이 들어 있나

| 파일 | 내용 |
|---|---|
| `index.html` / `styles.css` / `app.js` | 편집형 단일 페이지 (라이트·다크, 라이트박스, 검색, 표 보기) |
| `data.js` | 챕터 9개(핵심·화면 관찰·동작·따라하기) + 프레임 1,269개(시점·챕터·자막·OCR) + 문장 단위 자막 182개 |
| `frames/f_XXXX.webp` | 1600px 프레임 1,269장 (원본 1920×1080, 1초 간격 · 빈 구간 0) |
| `frames/thumb/f_XXXX.webp` | 480px 썸네일 1,269장 (srcset으로 자동 선택) |
| `key/key-01..09.webp` | 챕터 대표 프레임 **1920 네이티브** (quality 90 · text 프리셋) |
| `svg/ch01..09.svg` | 챕터 9개의 벡터 도해 (원본 픽셀이 아닌 구조 재구성) |
| `scripts/` | 재현 파이프라인 (프레임 추출 → OCR → data.js) 및 챕터 텍스트 원본 `key_meta.json` |

## 만든 방법

1. `yt-dlp`로 원본(1920×1080, 30fps)과 한국어 자동 자막을 받는다.
2. `ffmpeg -vf fps=1`로 1초 프레임을 만들고 **한 장도 버리지 않는다** — 0~1268초 전 구간, 빈 구간 0(`scripts/extract_frames.sh`).
3. 남긴 프레임을 **lanczos 다운스케일 + libwebp `text` 프리셋**(터미널 UI 화면용, quality 84) 1600px와 480px 썸네일(quality 76)로 만들고, 같은 프레임에 `rapidocr`(영어 모델)를 돌려 좌표 포함 텍스트 줄을 저장한다(`scripts/ocr_frames.py`).
3-1. 챕터 대표 그림은 `scripts/make_svgs.py`로 **벡터 도해**를 생성한다(창 구조·페인·명령만 다시 그린 독립 도해).
4. OCR 결과에서 하단 자막 바(y>930px)와 우하단 얼굴 카메라(x>1560, y>740)를 제외하고 위→아래 순서로 합친다.
5. 자막은 유튜브 자동 자막을 시간축으로 정렬해 덮는 구간의 문장을 붙인다(`scripts/build_data.py`).
6. `rea-video`(레아)로 장면·오디오를 분해하고, 챕터 대표 프레임을 사람이 눈으로 확인해 `key_meta.json`의 관찰 항목을 작성했다.

## 상호작용 (kmeans-kv-cache 방식 차용)

| 요소 | 동작 |
|---|---|
| 「원본 프레임 / SVG 도해 / 나란히 비교」 | 세 가지 보기 전환. 나란히는 원본(위)과 벡터 도해(아래)를 동시에 |
| 「단계 재생」 (2.2초 간격) | 챕터의 동작을 한 단계씩 넘기며 그 시점의 실제 프레임으로 이동 |
| 단계 목록 클릭 | 그 단계 시점으로 즉시 이동 |
| `2 / 5 단계 · 09:53` | 현재 단계와 화면 시각 |

## 재현

```bash
# 원본·자막
yt-dlp -f "bv*[height<=1080]+ba/b" -o source.%(ext)s https://youtu.be/1AlbTXb8oPc
yt-dlp --skip-download --write-auto-subs --sub-langs ko --sub-format vtt -o cap.%(ext)s https://youtu.be/1AlbTXb8oPc

# 프레임 · OCR · 데이터
bash scripts/extract_frames.sh source.webm work      # work/all/f_00001.jpg ...
python scripts/ocr_frames.py work                    # work/ocr/f_0000.json ...
python scripts/build_data.py work scripts/key_meta.json data.js
```

## 한계

- 프레임은 1초 간격입니다. 1초 안쪽(30fps 기준 30프레임)의 중간 상태는 담기지 않습니다.
- 챕터의 「단계 재생」은 챕터 구간을 단계 수로 나눈 **대표 시점**을 순서대로 보여줍니다. 단계별 정확한 프레임 번호를 영상에서 판독한 것은 아닙니다.
- 「나란히 비교」는 원본 프레임(위)과 벡터 도해(아래)를 함께 놓습니다. 도해는 구조 재구성이며 픽셀 복제가 아닙니다.
- OCR은 작은 글씨·흐릿한 스크롤·한글 UI 조각을 놓칩니다. 검색을 돕는 색인이며 완전한 전사가 아닙니다.
- 자동 자막은 고유명사를 틀립니다(허더→하더, 코드팩토리→코덱스 등). 사이트의 해설은 자막을 그대로 옮기지 않고 화면과 대조해 새로 작성했습니다.
- 영상이 설명하는 기능·단축키는 게시 시점(2026-10-29) 기준입니다.

## 출처와 권리

원본 영상·화면·음성은 **코드팩토리**의 자료입니다. 이 저장소의 프레임 이미지는 분석·인용 목적이며, 사이트의 해설 텍스트와 코드는 dogebi의 독립 분석입니다. 원저작자·허더 개발팀과의 제휴나 공식 문서가 아닙니다.
