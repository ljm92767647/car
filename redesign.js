/* 메뉴(줄 세개) 안에 계급표·분류별 개수·Just by Design을 모아 보여준다.
   기존 컨트롤과 자유 보기(roam) 동작에는 손대지 않는다. */
(() => {
  'use strict';
  const header = document.querySelector('body > header');
  const D = window.COLLECTION;
  if (!header || !D) return;
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const cars = Object.values(D.cars);
  const label = name => name === '메르세데스 벤츠' ? '벤츠(마이바흐)' : name;
  const key = s => s.replace(/[\s()]/g, '').toLowerCase();

  /* 브랜드별 보유 수 */
  const byBrand = new Map();
  cars.forEach(c => byBrand.set(c.brand, (byBrand.get(c.brand) || 0) + 1));
  /* 주차장 분류별 보유 수 */
  const byClass = D.parking.map(g => [g.label.replace(/\s*\(old money style\)/, ''), g.cars.length]);

  const panel = el('div', 'rx-panel');

  /* 1) 차량계급도 — 계급별 브랜드와 내 보유 수 */
  const rank = el('section', 'rx-rank');
  rank.append(el('h2', null, '차량계급도 · 계급별 보유'));
  D.hierarchy.forEach(t => {
    const brands = t.brands.replace(/[()]/g, '').split('/').map(b => b.trim()).filter(Boolean);
    let n = 0;
    byBrand.forEach((count, brand) => {
      const k = key(brand);
      if (brands.some(b => key(b) === k || k.includes(key(b)) || key(b).includes(k))) n += count;
    });
    const row = el('div', 'rx-tier');
    row.append(el('span', 't', t.tier), el('span', 'b', t.brands));
    const num = el('span', 'n', n + '대');
    if (!n) num.classList.add('zero');
    row.append(num);
    rank.append(row);
  });

  /* 2) 분류별로 펼쳐 보는 개수 */
  const counts = el('section', 'rx-counts');
  counts.append(el('h2', null, '분류별 보유 수'));
  const fold = (title, entries, open) => {
    const d = el('details', 'rx-fold');
    if (open) d.open = true;
    const s = el('summary');
    s.append(el('span', null, title), el('span', 'c', entries.length + ' / ' + entries.reduce((a, b) => a + b[1], 0) + '대'));
    const ul = el('ul');
    entries.forEach(([name, n]) => {
      const li = el('li');
      li.append(el('em', null, label(name)), el('b', null, n));
      ul.append(li);
    });
    d.append(s, ul);
    return d;
  };
  counts.append(
    fold('주차장 분류별', byClass, true),
    fold('브랜드별', [...byBrand.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko')), false)
  );

  /* 3) Just by Design 토글을 패널 머리에 둔다 (표시 조건은 기존 로직 유지) */
  const classic = document.getElementById('classic-control');
  const headRow = el('div', 'rx-panel-head');
  if (classic) headRow.append(classic);
  panel.prepend(headRow);

  panel.append(rank, counts);
  /* 패널은 본문 레이아웃을 밀지 않도록 바 아래에 떠 있는 오버레이로 둔다.
     (목록·자유 보기의 뷰포트 크기, 카메라, 시작 화면을 그대로 두기 위함) */
  document.body.append(panel);
})();
