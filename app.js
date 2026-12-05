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
  $('stat-frames').textContent = A.frames.length;
  const ocrLines = A.frames.reduce((n, f) => n + (f.o ? f.o.split('\n').length : 0), 0);
  const statLines = $('stat-lines');
  statLines.textContent = ocrLines.toLocaleString();
  $('m-frames').textContent = A.frames.length;
  $('m-lines').textContent = ocrLines.toLocaleString();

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
  function show(i, scroll) {
    chapter = Math.max(0, Math.min(A.chapters.length - 1, i));
    const c = A.chapters[chapter];
    $('key-image').src = `./key/key-${pad(chapter + 1)}.webp`;
    $('key-open').href = `./key/key-${pad(chapter + 1)}.webp`;
    $('key-image').alt = `${time(c.start)} 대표 프레임 · ${c.title}`;
    $('key-label').textContent = `FRAME ${pad(chapter + 1)}`;
    $('key-time').textContent = time(c.start);
    $('key-source').textContent = `원본 프레임 · ${time(c.start)}`;
    $('key-count').textContent = `${pad(chapter + 1)} / ${pad(A.chapters.length)}`;
    $('scene-range').textContent = `${time(c.start)} — ${time(c.end)}`;
    $('scene-title').textContent = c.title;
    $('scene-point').textContent = c.point;
    bullets($('scene-screen'), c.screen);
    bullets($('scene-steps'), c.steps);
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
      const img = document.createElement('img'); img.loading = 'lazy'; img.src = `./frames/f_${pad4(f.t)}.webp`;
      img.alt = `${time(f.t)} 프레임`; img.width = 1024; img.height = 576;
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
    $('lb-img').alt = `${time(f.t)} 프레임`;
    $('lb-time').textContent = time(f.t);
    $('lb-ch').textContent = `${pad(f.c + 1)} · ${A.chapters[f.c].title}`;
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
    document.body.style.overflow = '';
    lbIndex = -1;
  }
  $('lb-close').addEventListener('click', closeLightbox);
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
      img.loading = 'lazy'; img.decoding = 'async'; img.width = 1024; img.height = 576;
      img.src = `./frames/f_${pad4(f.t)}.webp`; img.alt = `${time(f.t)} 프레임`;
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
      highlight(tdO, (f.o || '').split('\n').slice(0, 6).join(' / '), q);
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

  $('strip-jump').addEventListener('click', () => { $('ch').value = String(chapter); applyFilter(); });
  $('prev').addEventListener('click', () => show(chapter - 1, true));
  $('next').addEventListener('click', () => show(chapter + 1, true));

  /* ---------- 시작 ---------- */
  const fromUrl = Number(new URL(location.href).searchParams.get('c'));
  show(Number.isInteger(fromUrl) && fromUrl > 0 ? fromUrl - 1 : 0, false);
  applyFilter();
  renderSubs();
})();
