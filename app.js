// 프레임 아틀라스: 챕터 탐색 · 전체 프레임 그리드/표 · 라이트박스 · 자막 인덱스
(() => {
  'use strict';
  const A = window.ATLAS;
  const $ = id => document.getElementById(id);
  const time = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const pad = n => String(n).padStart(2, '0');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const pad4 = n => String(n).padStart(4, '0');

  let chapter = 0;
  let list = A.frames.slice();      // 현재 필터 결과
  let lbIndex = -1;
  let lbT = 0;                      // 라이트박스에 열린 프레임 시각(1:1 확대용)
  let view = 'frame';               // 'frame' = 원본 픽셀, 'svg' = 벡터 도해

  /* ---------- 테마 · 밀도 ---------- */
  const themeBtn = $('theme');
  function paintTheme() {
    const dark = document.documentElement.dataset.theme === 'dark';
    themeBtn.textContent = dark ? '라이트 모드' : '다크 모드';
    themeBtn.setAttribute('aria-pressed', String(dark));
  }
  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('herdr-atlas-theme', next); } catch {}
    paintTheme();
  });
  paintTheme();

  const densityBtn = $('density');
  densityBtn.addEventListener('click', () => {
    const big = densityBtn.getAttribute('aria-pressed') !== 'true';
    densityBtn.setAttribute('aria-pressed', String(big));
    densityBtn.textContent = big ? '작은 프레임' : '큰 프레임';
    document.documentElement.style.setProperty('--cell', big ? '300px' : '190px');
  });

  /* ---------- 진행 바 ---------- */
  const bar = $('bar');
  addEventListener('scroll', () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`;
  }, { passive: true });

  /* ---------- 히어로 통계 ---------- */
  $('stat-frames').textContent = A.frames.length.toLocaleString();
  const ocrLines = A.frames.reduce((n, f) => n + (f.o ? f.o.split('\n').length : 0), 0);
  const statLines = $('stat-lines');
  statLines.textContent = ocrLines.toLocaleString();
  $('m-frames').textContent = A.frames.length.toLocaleString();
  $('m-lines').textContent = ocrLines.toLocaleString();
  const statSubs = $('stat-subs');
  if (statSubs) statSubs.textContent = A.subs.length.toLocaleString();

  /* ---------- 히어로 지도 ---------- */
  (function map() {
    const host = $('map-rows');
    const total = A.video.duration;
    A.chapters.forEach((c, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.chapter = i;
      const tm = document.createElement('time'); tm.textContent = time(c.start);
      const track = document.createElement('span'); track.className = 'track';
      const fill = document.createElement('span'); fill.className = 'fill';
      fill.style.left = `${(c.start / total) * 100}%`;
      fill.style.width = `${((c.end - c.start) / total) * 100}%`;
      track.append(fill);
      const nm = document.createElement('span'); nm.className = 'name';
      nm.textContent = `${pad(i + 1)} · ${c.title}`;
      b.append(tm, track, nm);
      b.addEventListener('click', () => show(i, true));
      li.append(b); host.append(li);
    });
  })();

  /* ---------- 챕터 목록 ---------- */
  function renderList() {
    const q = $('search').value.trim().toLowerCase();
    const kind = $('filter').value;
    const frag = document.createDocumentFragment();
    let n = 0;
    A.chapters.forEach((c, i) => {
      const hay = [c.title, c.point, ...c.screen, ...c.steps, ...c.do].join(' ').toLowerCase();
      if ((kind !== 'all' && c.kind !== kind) || (q && !hay.includes(q))) return;
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chapter-button'; b.dataset.chapter = i;
      if (i === chapter) b.setAttribute('aria-current', 'step');
      const num = document.createElement('span'); num.className = 'chapter-number'; num.textContent = pad(i + 1);
      const tx = document.createElement('span');
      const nm = document.createElement('b'); nm.textContent = c.title;
      const meta = document.createElement('small');
      meta.textContent = `${time(c.start)} — ${time(c.end)} · ${c.frames} 프레임`;
      tx.append(nm, meta); b.append(num, tx);
      b.addEventListener('click', () => {
        show(i, true);
        if (innerWidth < 801) $('scene-title').scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
      });
      li.append(b); frag.append(li); n++;
    });
    $('chapter-list').replaceChildren(frag);
    $('result-count').textContent = `${n} / ${A.chapters.length} 챕터`;
    $('empty').hidden = n !== 0;
  }

  /* ---------- 챕터 상세 ---------- */
  function bullets(host, items) {
    const ul = document.createElement('ul');
    ul.style.cssText = 'margin:0;padding-left:17px;font-size:14px;color:var(--muted);line-height:1.7';
    items.forEach(t => { const li = document.createElement('li'); li.textContent = t; ul.append(li); });
    host.replaceChildren(ul);
  }
  /* ---------- 단계 플레이어 · 나란히 비교 (kmeans-kv-cache 방식) ---------- */
  let stepIdx = -1, stepTimer = null, override = null;

  function nearestFrame(t) {
    let best = A.frames[0];
    for (const f of A.frames) {
      if (Math.abs(f.t - t) < Math.abs(best.t - t)) best = f;
      if (f.t > t) break;
    }
    return best;
  }
  function stepTimes(c) {
    const n = c.steps.length, span = Math.max(1, c.end - c.start);
    return c.steps.map((_, k) => Math.round(c.start + span * (k + 0.5) / n));
  }
  function stopSteps() {
    if (stepTimer) { clearInterval(stepTimer); stepTimer = null; }
    const b = $('step-play');
    if (b) { b.setAttribute('aria-pressed', 'false'); b.textContent = '단계 재생'; }
  }
  function paintPipe() {
    const c = A.chapters[chapter];
    document.querySelectorAll('#scene-steps .pipe li').forEach((li, k) => {
      if (k === stepIdx) li.setAttribute('aria-current', 'true'); else li.removeAttribute('aria-current');
    });
    const pos = $('step-pos');
    if (!pos) return;
    if (stepIdx < 0) { pos.hidden = true; pos.textContent = ''; }
    else { pos.hidden = false; pos.textContent = `${stepIdx + 1} / ${c.steps.length} 단계 · ${time(override)}`; }
  }
  function renderPipe(c) {
    const times = stepTimes(c);
    const ol = document.createElement('ol');
    ol.className = 'pipe';
    c.steps.forEach((text, k) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      const n = document.createElement('span'); n.className = 'num'; n.textContent = k + 1;
      const tx = document.createElement('span'); tx.textContent = text;
      const tm = document.createElement('em'); tm.textContent = time(times[k]);
      b.append(n, tx, tm);
      b.addEventListener('click', () => gotoStep(k));
      li.append(b);
      ol.append(li);
    });
    $('scene-steps').replaceChildren(ol);
    paintPipe();
  }
  function gotoStep(k, keepTimer) {
    if (!keepTimer) stopSteps();
    const c = A.chapters[chapter];
    if (k < 0 || k >= c.steps.length) { stepIdx = -1; override = null; }
    else { stepIdx = k; override = stepTimes(c)[k]; }
    paintVisual(); paintPipe();
  }
  function paintVisual() {
    const c = A.chapters[chapter];
    const svgSrc = `./svg/ch${pad(chapter + 1)}.svg`;
    const f = override != null ? nearestFrame(override) : null;
    const frameSrc = f ? `./frames/f_${pad4(f.t)}.webp` : `./key/key-${pad(chapter + 1)}.webp`;
    const ft = f ? f.t : c.start;
    const pair = $('key-pair'), single = $('key-image');
    $('pair-svg').src = svgSrc;
    $('pair-frame').src = frameSrc;
    $('pair-frame-cap').textContent = `원본 프레임 · ${time(ft)}`;
    pair.hidden = view !== 'pair';
    single.hidden = view === 'pair';
    if (view === 'pair') {
      $('key-open').href = frameSrc;
    } else {
      const src = view === 'svg' ? svgSrc : frameSrc;
      single.src = src;
      $('key-open').href = src;
      single.alt = view === 'svg' ? `SVG 도해 · ${c.title}` : `${time(ft)} 프레임 · ${c.title}`;
    }
    $('key-label').textContent = view === 'pair' ? `PAIR ${pad(chapter + 1)}`
      : `${view === 'svg' ? 'SVG' : (stepIdx >= 0 ? `STEP ${stepIdx + 1}` : 'FRAME')} ${pad(chapter + 1)}`;
    $('key-time').textContent = view === 'svg' ? 'vector' : time(ft);
    $('key-source').textContent = view === 'svg'
      ? `SVG 도해 · 재구성 (${time(c.start)} 화면 구조)`
      : view === 'pair'
        ? `위 원본 화면 · 아래 벡터 도해${stepIdx >= 0 ? ` · 단계 ${stepIdx + 1}` : ''}`
        : stepIdx >= 0 ? `원본 프레임 · ${time(ft)} (단계 ${stepIdx + 1})` : `원본 프레임 · ${time(ft)}`;
  }
  function show(i, scroll) {
    chapter = Math.max(0, Math.min(A.chapters.length - 1, i));
    stopSteps(); stepIdx = -1; override = null;
    const c = A.chapters[chapter];
    paintVisual();
    $('key-count').textContent = `${pad(chapter + 1)} / ${pad(A.chapters.length)}`;
    $('scene-range').textContent = `${time(c.start)} — ${time(c.end)}`;
    $('scene-title').textContent = c.title;
    $('scene-point').textContent = c.point;
    bullets($('scene-screen'), c.screen);
    renderPipe(c);
    bullets($('scene-do'), c.do);
    $('watch').href = `https://youtu.be/${A.video.id}?t=${Math.floor(c.start)}`;
    $('prev').disabled = chapter === 0;
    $('next').disabled = chapter === A.chapters.length - 1;
    document.querySelectorAll('#map-rows button').forEach((b, k) => {
      if (k === chapter) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    $('strip-label').textContent = `이 챕터의 프레임 ${c.frames}장`;
    $('strip-jump').href = '#atlas';

    const frag = document.createDocumentFragment();
    A.frames.filter(f => f.c === chapter).forEach(f => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cell';
      const img = document.createElement('img');
      img.loading = 'lazy'; img.decoding = 'async';
      img.src = `./frames/thumb/f_${pad4(f.t)}.webp`;
      img.srcset = `./frames/thumb/f_${pad4(f.t)}.webp 480w, ./frames/f_${pad4(f.t)}.webp 1600w`;
      img.sizes = '(max-width:760px) 32vw, 120px';
      img.alt = `${time(f.t)} 프레임`; img.width = 480; img.height = 270;
      const sp = document.createElement('span'); sp.textContent = time(f.t);
      b.append(img, sp);
      b.addEventListener('click', () => openLightbox(A.frames.indexOf(f)));
      frag.append(b);
    });
    $('strip').replaceChildren(frag);
    const panel = document.querySelector('.visual-column');
    panel.classList.remove('arrive');
    if (!reduced.matches) requestAnimationFrame(() => panel.classList.add('arrive'));
    renderList();
    const url = new URL(location.href); url.searchParams.set('c', chapter + 1);
    try { history.replaceState(null, '', url); } catch {}
    if (scroll) $('chapters').scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---------- 라이트박스 ---------- */
  const lb = $('lb');
  function openLightbox(idx) {
    if (idx < 0 || idx >= list.length) return;
    lbIndex = idx;
    const f = list[idx];
    $('lb-img').src = `./frames/f_${pad4(f.t)}.webp`;
    $('lb-img').setAttribute('srcset', `./frames/thumb/f_${pad4(f.t)}.webp 480w, ./frames/f_${pad4(f.t)}.webp 1600w`);
    $('lb-img').setAttribute('sizes', '(max-width:1050px) 92vw, min(900px, 62vw)');
    lbT = f.t;
    $('lb-img').alt = `${time(f.t)} 프레임`;
    $('lb-time').textContent = time(f.t);
    const nLines = f.o ? f.o.split('\n').length : 0;
    $('lb-ch').textContent = `${pad(f.c + 1)} · ${A.chapters[f.c].title} · OCR ${nLines}줄`;
    $('lb-watch').href = `https://youtu.be/${A.video.id}?t=${f.t}`;
    $('lb-sub').textContent = f.s || '(이 시점에 자막 없음)';
    const host = $('lb-ocr');
    host.replaceChildren();
    if (!f.o) { const p = document.createElement('p'); p.textContent = '(이 프레임에서 읽힌 텍스트 없음)'; host.append(p); }
    else f.o.split('\n').forEach(line => { const p = document.createElement('p'); p.textContent = line; host.append(p); });
    lb.classList.add('on');
    document.body.style.overflow = 'hidden';
    $('lb-close').focus({ preventScroll: true });
  }
  function closeLightbox() {
    lb.classList.remove('on');
    lb.classList.remove('zoom');
    document.body.style.overflow = '';
    lbIndex = -1;
  }
  const lbZoomBtn = $('lb-zoom');
  function setZoom(on) {
    lb.classList.toggle('zoom', on);
    lbZoomBtn.setAttribute('aria-pressed', String(on));
    lbZoomBtn.textContent = on ? '화면 맞춤' : '1:1 확대';
    const img = $('lb-img');
    if (on) {
      img.setAttribute('srcset', `./frames/f_${pad4(lbT)}.webp 1600w`);
      img.setAttribute('sizes', '1600px');
    } else {
      img.setAttribute('srcset', `./frames/thumb/f_${pad4(lbT)}.webp 480w, ./frames/f_${pad4(lbT)}.webp 1600w`);
      img.setAttribute('sizes', '(max-width:1050px) 92vw, min(900px, 62vw)');
    }
  }
  lbZoomBtn.addEventListener('click', () => setZoom(!lb.classList.contains('zoom')));
  $('lb-img').addEventListener('click', () => setZoom(!lb.classList.contains('zoom')));
  $('lb-close').addEventListener('click', () => { setZoom(false); closeLightbox(); });
  $('lb-prev').addEventListener('click', () => openLightbox(lbIndex - 1));
  $('lb-next').addEventListener('click', () => openLightbox(lbIndex + 1));
  lb.addEventListener('click', e => { if (e.target === lb) closeLightbox(); });
  addEventListener('keydown', e => {
    if (!lb.classList.contains('on')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft' && lbIndex > 0) openLightbox(lbIndex - 1);
    if (e.key === 'ArrowRight' && lbIndex < list.length - 1) openLightbox(lbIndex + 1);
  });

  /* ---------- 아틀라스 ---------- */
  A.chapters.forEach((c, i) => {
    const o = document.createElement('option');
    o.value = String(i); o.textContent = `${pad(i + 1)} ${c.title}`;
    $('ch').append(o);
  });

  function highlight(host, text, q) {
    host.replaceChildren();
    if (!q) { host.textContent = text; return; }
    const lower = text.toLowerCase();
    let at = 0, from = 0;
    while ((at = lower.indexOf(q, from)) !== -1) {
      if (at > from) host.append(text.slice(from, at));
      const m = document.createElement('mark'); m.textContent = text.slice(at, at + q.length);
      host.append(m); from = at + q.length;
    }
    host.append(text.slice(from));
  }

  function applyFilter() {
    const q = $('q').value.trim().toLowerCase();
    const ch = $('ch').value;
    list = A.frames.filter(f => {
      if (ch !== 'all' && String(f.c) !== ch) return false;
      if (!q) return true;
      return (f.s || '').toLowerCase().includes(q) || (f.o || '').toLowerCase().includes(q);
    });
    $('atlas-count').textContent = `${list.length} / ${A.frames.length} 프레임` + (q ? ` · "${q}" 검색` : '') + (ch === 'all' ? '' : ` · ${pad(Number(ch) + 1)} 챕터`);
    if ($('view').value === 'table') renderTable(q); else renderGrid(q);
  }

  function renderGrid(q) {
    $('table-wrap').hidden = true;
    $('grid').hidden = false;
    const frag = document.createDocumentFragment();
    list.forEach((f, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cell'; b.title = `${time(f.t)} · ${f.s || ''}`;
      b.addEventListener('click', () => openLightbox(i));
      const img = document.createElement('img');
      img.loading = 'lazy'; img.decoding = 'async'; img.width = 480; img.height = 270;
      img.src = `./frames/thumb/f_${pad4(f.t)}.webp`;
      img.srcset = `./frames/thumb/f_${pad4(f.t)}.webp 480w, ./frames/f_${pad4(f.t)}.webp 1600w`;
      img.sizes = '(max-width:760px) 46vw, 320px';
      img.alt = `${time(f.t)} 프레임`;
      const badge = document.createElement('span'); badge.className = 'badge'; badge.textContent = time(f.t);
      const cap = document.createElement('span'); cap.className = 'cap';
      highlight(cap, f.s || '', q);
      b.append(img, badge, cap); frag.append(b);
    });
    $('grid').replaceChildren(frag);
  }

  function renderTable(q) {
    $('grid').hidden = true;
    $('table-wrap').hidden = false;
    const frag = document.createDocumentFragment();
    list.forEach((f, i) => {
      const tr = document.createElement('tr');
      const tdT = document.createElement('td'); tdT.className = 't'; tdT.textContent = time(f.t);
      tdT.addEventListener('click', () => openLightbox(i));
      const tdC = document.createElement('td'); tdC.textContent = pad(f.c + 1);
      const tdS = document.createElement('td'); highlight(tdS, f.s || '', q);
      const tdO = document.createElement('td'); tdO.className = 'txt';
      highlight(tdO, (f.o || '').split('\n').slice(0, 14).join(' / '), q);
      tr.append(tdT, tdC, tdS, tdO); frag.append(tr);
    });
    $('table-body').replaceChildren(frag);
  }

  $('q').addEventListener('input', applyFilter);
  $('ch').addEventListener('change', applyFilter);
  $('view').addEventListener('change', applyFilter);
  $('reset').addEventListener('click', () => { $('q').value = ''; $('ch').value = 'all'; applyFilter(); });
  $('search').addEventListener('input', renderList);
  $('filter').addEventListener('change', renderList);

  /* ---------- 자막 인덱스 ---------- */
  function renderSubs() {
    const q = $('sq').value.trim().toLowerCase();
    const frag = document.createDocumentFragment();
    let n = 0;
    A.subs.forEach(s => {
      if (q && !s.s.toLowerCase().includes(q)) return;
      const row = document.createElement('div');
      const tm = document.createElement('time'); tm.textContent = time(s.t);
      const tx = document.createElement('span');
      highlight(tx, s.s, q);
      row.append(tm, tx);
      row.addEventListener('click', () => {
        const idx = A.frames.findIndex(f => f.t >= s.t - 1);
        const f = A.frames[idx < 0 ? A.frames.length - 1 : idx];
        list = A.frames.slice(); $('q').value = ''; $('ch').value = 'all';
        applyFilter();
        openLightbox(A.frames.indexOf(f));
      });
      frag.append(row); n++;
    });
    $('subs-list').replaceChildren(frag);
    if (!n) { const p = document.createElement('div'); p.textContent = '일치하는 자막이 없습니다.'; $('subs-list').append(p); }
  }
  $('sq').addEventListener('input', renderSubs);

  document.querySelectorAll('.view-toggle [data-view]').forEach(b => {
    b.addEventListener('click', () => {
      view = b.dataset.view;
      document.querySelectorAll('.view-toggle [data-view]').forEach(x =>
        x.setAttribute('aria-pressed', String(x.dataset.view === view)));
      paintVisual();
    });
  });
  $('strip-jump').addEventListener('click', () => { $('ch').value = String(chapter); applyFilter(); });
  $('step-play').addEventListener('click', () => {
    const c = A.chapters[chapter];
    if (stepTimer) { stopSteps(); return; }
    stepIdx = stepIdx < 0 ? 0 : stepIdx;
    gotoStep(stepIdx);
    const b = $('step-play');
    b.setAttribute('aria-pressed', 'true'); b.textContent = '일시정지';
    stepTimer = setInterval(() => {
      if (stepIdx >= c.steps.length - 1) { stopSteps(); return; }
      gotoStep(stepIdx + 1, true);
    }, 2200);
  });
  $('prev').addEventListener('click', () => show(chapter - 1, true));
  $('next').addEventListener('click', () => show(chapter + 1, true));


  /* ---------- 학습 모드 ---------- */
  let stIdx = 0, stTimer = null;

  function paintStudy() {
    const f = A.frames[stIdx];
    const c = A.chapters[f.c];
    const prev = stIdx > 0 ? A.frames[stIdx - 1] : null;
    const img = $('st-img');
    img.src = `./frames/f_${pad4(f.t)}.webp`;
    img.setAttribute('srcset', `./frames/thumb/f_${pad4(f.t)}.webp 480w, ./frames/f_${pad4(f.t)}.webp 1600w`);
    img.setAttribute('sizes', '(max-width:1050px) 92vw, 44vw');
    img.alt = `${time(f.t)} 화면`;
    $('st-open').href = `./frames/f_${pad4(f.t)}.webp`;
    $('st-watch').href = `https://youtu.be/${A.video.id}?t=${f.t}`;
    $('st-time').textContent = time(f.t);
    $('st-ch').textContent = `${pad(f.c + 1)} · ${c.title}`;
    $('st-cap').textContent = `원본 프레임 · ${time(f.t)}`;
    $('st-sentence').textContent = f.s || '(이 시점에 자막 없음)';

    const lines = f.o ? f.o.split('\n').filter(Boolean) : [];
    const pset = new Set(prev && prev.o ? prev.o.split('\n') : []);
    // 아이콘 오인식·기호 조각('口口口', '···')은 '새 줄'에서 걸러낸다(전체 OCR에는 그대로 남는다)
    const useful = l => l.trim().length >= 2 && ((l.match(/[A-Za-z0-9가-힣]/g) || []).length >= 2);
    const fresh = lines.filter(l => !pset.has(l) && useful(l));
    $('st-newcount').textContent = fresh.length ? `${fresh.length}줄` : '변화 없음';
    const nh = $('st-new');
    nh.replaceChildren();
    if (!fresh.length) {
      const p = document.createElement('p');
      p.className = 'study-muted';
      p.textContent = '직전 초와 같은 화면입니다 — 정지 구간. 다음 초로 넘겨 보세요.';
      nh.append(p);
    } else {
      fresh.slice(0, 14).forEach(l => {
        const p = document.createElement('p'); p.textContent = l; nh.append(p);
      });
      if (fresh.length > 14) {
        const p = document.createElement('p');
        p.className = 'study-more';
        p.textContent = `+${fresh.length - 14}줄 더 — 아래 「화면에서 읽힌 텍스트」를 펼치면 강조되어 있습니다.`;
        nh.append(p);
      }
    }
    $('st-ocrcount').textContent = `${lines.length}줄`;
    const oh = $('st-ocr');
    oh.replaceChildren();
    lines.forEach(l => {
      const p = document.createElement('p');
      if (!pset.has(l)) p.className = 'is-new';
      if (!useful(l)) p.className += ' is-junk';
      p.textContent = l;
      oh.append(p);
    });
    $('st-point').textContent = c.point;
    bullets($('st-do'), c.do);
    $('st-range').value = f.t;
  }

  function stGo(i) {
    stIdx = Math.max(0, Math.min(A.frames.length - 1, i));
    paintStudy();
  }
  function stSentence(dir) {
    const t = A.frames[stIdx].t;
    let k = 0;
    A.subs.forEach((s, n) => { if (s.t <= t) k = n; });
    const j = Math.max(0, Math.min(A.subs.length - 1, k + dir));
    const t2 = A.subs[j].t;
    const idx = A.frames.findIndex(f => f.t >= t2);
    stGo(idx < 0 ? A.frames.length - 1 : idx);
  }
  function stStop() {
    if (stTimer) { clearInterval(stTimer); stTimer = null; }
    $('st-play').setAttribute('aria-pressed', 'false');
    $('st-play').textContent = '▶ 자동';
  }
  $('st-prev').addEventListener('click', () => { stStop(); stGo(stIdx - 1); });
  $('st-next').addEventListener('click', () => { stStop(); stGo(stIdx + 1); });
  $('st-sprev').addEventListener('click', () => { stStop(); stSentence(-1); });
  $('st-snext').addEventListener('click', () => { stStop(); stSentence(1); });
  $('st-range').addEventListener('input', e => { stStop(); stGo(Number(e.target.value)); });
  $('st-play').addEventListener('click', () => {
    if (stTimer) { stStop(); return; }
    $('st-play').setAttribute('aria-pressed', 'true');
    $('st-play').textContent = '⏸ 정지';
    stTimer = setInterval(() => {
      if (stIdx >= A.frames.length - 1) { stStop(); return; }
      stGo(stIdx + 1);
    }, 1200);
  });
  addEventListener('keydown', e => {
    if (lb.classList.contains('on')) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    const r = document.getElementById('study').getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); stStop(); e.shiftKey ? stSentence(-1) : stGo(stIdx - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); stStop(); e.shiftKey ? stSentence(1) : stGo(stIdx + 1); }
    else if (e.key === ' ') { e.preventDefault(); $('st-play').click(); }
  });

  /* ---------- 시작 ---------- */
  const fromUrl = Number(new URL(location.href).searchParams.get('c'));
  show(Number.isInteger(fromUrl) && fromUrl > 0 ? fromUrl - 1 : 0, false);
  paintStudy();
  applyFilter();
  renderSubs();
})();
