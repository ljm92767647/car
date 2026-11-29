/* 2026 showroom refresh — 항상 열린 바(LIST/ROAM), 오른쪽 끝 줄세개 → INDEX 팝업, 카드형 시작 화면.
   레이아웃·카메라·자유(ROAM) 동작은 건드리지 않는다. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), body = document.body, D = window.COLLECTION;
  const header = document.querySelector('body > header');
  if (!header || !D) return;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const pad = n => String(n).padStart(2, '0');

  /* ---- 바는 항상 열려 있고 기본 햄버거는 쓰지 않는다 ---- */
  const keepOpen = () => {
    if (body.dataset.menuOpen !== 'true') {
      body.dataset.menuOpen = 'true';
      header.inert = false;
      header.setAttribute('aria-hidden', 'false');
    }
  };
  keepOpen();
  new MutationObserver(keepOpen).observe(body, {attributes: true, attributeFilter: ['data-menu-open']});

  /* ---- LIST / ROAM ---- */
  const label = (sel, text) => { const b = $(sel); if (b) b.textContent = text; };
  label('[data-presentation-button="list"]', 'LIST');
  label('[data-presentation-button="free"]', 'ROAM');
  label('[data-mode="parking"]', 'By Parking lot');
  label('[data-mode="brand"]', 'By Brand');

  /* ---- 시작 화면 상태 플래그 ---- */
  const entry = $('#collection-entry');
  const syncHome = () => { body.dataset.entryHome = String(!!entry && !entry.hidden); };
  if (entry) { syncHome(); new MutationObserver(syncHome).observe(entry, {attributes: true, attributeFilter: ['hidden']}); }

  /* ---- 데이터 ---- */
  const cars = Object.values(D.cars);
  const brandCounts = () => {
    const m = new Map();
    cars.forEach(c => m.set(c.brand, (m.get(c.brand) || 0) + 1));
    return m;
  };
  const classCounts = () => D.parking.map(g => [g.label.replace(/\s*\(old money style\)/, ''), g.cars.length]);
  const key = s => s.replace(/[\s()]/g, '').toLowerCase();
  const matches = (brand, name) => {
    const a = key(brand), b = key(name);
    return a === b || a.includes(b) || b.includes(a);
  };

  /* ---- 시작 화면: 01 / 02 행 + 히어로 ---- */
  const ROWS = {
    'By Category': {ko: '주차장 배치', note: () => D.parking.length + ' CLASSES'},
    'By Brand':    {ko: '차량 브랜드', note: () => brandCounts().size + ' BRANDS'}
  };
  function decorate() {
    if (!entry) return;
    if (!entry.querySelector('.entry-heading')) {
      const head = document.createElement('div');
      head.className = 'entry-heading';
      head.setAttribute('aria-hidden', 'true');
      head.innerHTML = '<i>A PRIVATE GARAGE</i><span>Car</span><em>Collection</em>';
      const hero = document.createElement('img');
      hero.className = 'entry-hero';
      hero.src = 'assets/detail/car-1.webp';
      hero.alt = '';
      hero.setAttribute('aria-hidden', 'true');
      hero.decoding = 'async';
      hero.addEventListener('load', placeHero);
      const stage = document.createElement('div');
      stage.className = 'entry-hero-stage';
      stage.append(hero);
      const scrim = document.createElement('div');
      scrim.className = 'entry-scrim';
      scrim.setAttribute('aria-hidden', 'true');
      entry.append(head, stage, scrim);
    }
    entry.querySelectorAll('.collection-choice').forEach((button, i) => {
      if (button.dataset.carded) return;
      const title = button.querySelector('.collection-choice-title');
      const meta = ROWS[title?.textContent.trim()];
      if (!meta) return;
      button.dataset.carded = 'true';
      const no = document.createElement('span');
      no.className = 'entry-card-no';
      no.textContent = pad(i + 1);
      const foot = document.createElement('span');
      foot.className = 'entry-card-meta';
      foot.innerHTML = `<span>${meta.ko}</span><b>${meta.note()} →</b>`;
      button.prepend(no);
      button.append(foot);
    });
  }
  /* 히어로 차량을 제목과 첫 행 사이 정중앙에 둔다 */
  function placeHero() {
    if (!entry || entry.hidden) return;
    const stage = entry.querySelector('.entry-hero-stage'), photo = entry.querySelector('.entry-hero');
    const head = entry.querySelector('.entry-heading'), first = entry.querySelector('.collection-choice');
    if (!stage || !photo || !head || !first) return;
    const base = entry.getBoundingClientRect();
    const top = head.getBoundingClientRect().bottom - base.top + 12;
    const bottom = first.getBoundingClientRect().top - base.top - 32;
    stage.style.top = top.toFixed(1) + 'px';
    stage.style.height = Math.max(80, bottom - top).toFixed(1) + 'px';
    window.CarHeroFraming.placePhoto(photo, stage, stage);
  }
  if (entry) {
    decorate(); placeHero();
    new MutationObserver(() => { decorate(); placeHero(); }).observe(entry, {childList: true, attributes: true, attributeFilter: ['hidden']});
    new ResizeObserver(placeHero).observe(entry);
    addEventListener('resize', placeHero);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeHero);
  }

  /* ---- 오른쪽 끝 줄세개 버튼 ---- */
  const openButton = document.createElement('button');
  openButton.id = 'index-open';
  openButton.type = 'button';
  openButton.setAttribute('aria-haspopup', 'dialog');
  openButton.setAttribute('aria-label', '차량계급도와 컬렉션 통계');
  openButton.innerHTML = '<span class="ix-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
  header.append(openButton);

  const dialog = document.createElement('dialog');
  dialog.id = 'index-dialog';
  dialog.setAttribute('aria-labelledby', 'index-title');
  document.body.append(dialog);

  function tierRows(counts) {
    return D.hierarchy.map((t, i) => {
      const names = t.brands.replace(/[()]/g, '').split('/').map(s => s.trim()).filter(Boolean);
      let total = 0;
      counts.forEach((n, brand) => { if (names.some(x => matches(brand, x))) total += n; });
      const parts = names.map(name => {
        let owned = 0;
        counts.forEach((n, brand) => { if (matches(brand, name)) owned += n; });
        return owned ? `<b>${esc(name)}<sup>${owned}</sup></b>` : `<i>${esc(name)}</i>`;
      });
      return `<div class="ix-tier"><span class="n">${pad(i + 1)}</span><span class="t">${esc(t.tier)}</span>` +
             `<p>${parts.join('<s>/</s>')}</p>` +
             (total ? `<em>${pad(total)}</em>` : '<em class="z">—</em>') + '</div>';
    }).join('');
  }
  function bars(entries) {
    const max = Math.max(...entries.map(([, n]) => n), 1);
    return entries.map(([lab, n]) =>
      `<div class="ix-bar"><span>${esc(lab)}</span><u style="--w:${Math.round(n / max * 100)}%"></u><b>${pad(n)}</b></div>`
    ).join('');
  }
  const fold = (title, count, entries, open) =>
    `<details${open ? ' open' : ''}><summary><span>${title} · ${pad(count)}</span>` +
    `<span class="ix-sum-right">COUNT<span class="ix-sign">+</span></span></summary>` +
    `<div class="ix-bars">${bars(entries)}</div></details>`;

  function build() {
    const counts = brandCounts();
    const brandEntries = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'));
    const classEntries = classCounts().sort((a, b) => b[1] - a[1]);
    dialog.innerHTML =
      `<button type="button" class="ix-close" aria-label="닫기">✕</button><div class="ix-wrap">
        <div class="ix-head">
          <div><div class="ix-eyebrow">VEHICLE HIERARCHY × COLLECTION NUMBERS</div>
            <h2 id="index-title">Index <em>&amp; Numbers</em></h2></div>
          <div class="ix-stats">
            <div><b>${cars.length}</b><span>VEHICLES</span></div>
            <div><b>${counts.size}</b><span>BRANDS</span></div>
            <div><b>${D.parking.length}</b><span>CLASSES</span></div>
            <div><b>${pad(D.hierarchy.length)}</b><span>TIERS</span></div>
          </div>
        </div>
        <div class="ix-col"><h3>차량계급도<small>TIER 01 — ${D.hierarchy.length}</small></h3>${tierRows(counts)}</div>
        <div class="ix-folds">
          ${fold('주차장 분류별', classEntries.length, classEntries, true)}
          ${fold('브랜드별', brandEntries.length, brandEntries, false)}
        </div>
        <p class="ix-note">보유 브랜드는 굵게 · 위첨자 = 보유 대수</p>
      </div>`;
    dialog.querySelector('.ix-close').onclick = () => dialog.close();
  }
  openButton.onclick = () => { build(); dialog.showModal(); };
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  /* LIST/ROAM 스위치를 헤더 직계로 올려 바 정렬을 단순하게 만든다 */
  const vs = header.querySelector('.view-switch');
  if (vs && vs.parentElement !== header) header.append(vs);

  /* Just by Design 토글은 상단바 왼쪽(제목 옆)에 둔다 — 표시 조건은 app.js가 그대로 제어 */
  const classic = document.getElementById('classic-control');
  if (classic && classic.parentElement !== header) header.insertBefore(classic, header.children[1] || null);
})();
