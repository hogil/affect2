/* r78_kit.js — r07/r08 공용: 사고 1건의 물량·위치·FAB Out 일정 계산, 포맷, 모달 뼈대(동작만, 스타일은 각 시안). data.js/wave.js 는 읽기만 한다. */
(function () {
  var D = window.DATA, R = {};
  R.KEYS = ['scrap', 'fabin', 'fabout', 'eds', 'pkg', 'ship'];
  R.LABEL = { scrap: 'Scrap', fabin: 'FAB In', fabout: 'FAB Out', eds: 'EDS', pkg: 'PKG', ship: '출하' };
  R.SOON = 3;      // 첫 FAB Out 이 이 일수 이하면 임박
  R.DAYS = 21;     // D+0 ~ D+20
  R.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  R.fmt = function (n) { return Number(n).toLocaleString('en-US'); };
  R.pct = function (v) { return Math.round(v * 100); };
  R.dn = function (e) { return e === null || e === undefined ? '-' : e <= 0 ? 'D-DAY' : 'D-' + e; };
  R.date = function (n) { var p = D.todayFull.split('-'); return D.fmtDate(new Date(+p[0], +p[1] - 1, +p[2] + n)); };

  // 사고 1건 분석값. 사고 물량 = target, 제품 총 물량 = target + goodWafers, FAB 내 lot = stage==='fabin'
  R.stat = function (inc) {
    var st = inc.states, total = inc.target + inc.goodWafers;
    var fab = inc.lots.filter(function (l) { return l.stage === 'fabin'; })
      .sort(function (a, b) { return a.etaDays - b.etaDays || (a.lotid < b.lotid ? -1 : 1); });
    var due = Array.apply(null, Array(R.DAYS)).map(function (_, d) { return { day: d, wf: 0, lots: [] }; });
    fab.forEach(function (l) { if (l.etaDays >= 0 && l.etaDays < R.DAYS) { due[l.etaDays].wf += l.wf; due[l.etaDays].lots.push(l); } });
    var first = fab[0] || null, last = fab[fab.length - 1] || null;
    return {
      inc: inc, id: inc.id, total: total, target: inc.target, good: inc.goodWafers, pct: inc.target / total,
      lotN: inc.lots.length, fab: fab, due: due,
      loc: { scrap: st.scrap, fab: st.fabin, out: st.fabout + st.eds + st.pkg + st.ship },
      first: first, last: last,
      firstEta: first ? first.etaDays : null, lastEta: last ? last.etaDays : null,
      firstWf: first ? due[first.etaDays].wf : 0,
      hold: inc.lots.filter(function (l) { return l.status === 'HOLD'; }).length,
      p1: inc.lots.filter(function (l) { return l.prio === 'P1'; }).length,
      soon: !!first && first.etaDays <= R.SOON
    };
  };
  R.all = D.incidents.map(R.stat);
  // 임박순: 첫 FAB Out 이 이른 사고 먼저, 같으면 그날 도래 wafer 가 많은 사고 먼저
  R.byUrgency = R.all.slice().sort(function (a, b) { return a.firstEta - b.firstEta || b.firstWf - a.firstWf || (a.id < b.id ? -1 : 1); });
  R.maxDue = Math.max.apply(null, R.all.map(function (s) { return Math.max.apply(null, s.due.map(function (d) { return d.wf; })); }));

  var A = D.agg, sum = function (f) { return R.all.reduce(function (a, s) { return a + f(s); }, 0); };
  R.agg = {
    target: A.target, good: A.good, total: A.target + A.good,
    fab: sum(function (s) { return s.loc.fab; }), out: sum(function (s) { return s.loc.out; }), scrap: sum(function (s) { return s.loc.scrap; }),
    soonN: R.all.filter(function (s) { return s.soon; }).length,
    soonWf: sum(function (s) { return s.due.slice(0, R.SOON + 1).reduce(function (a, d) { return a + d.wf; }, 0); }),
    due: A.due.map(function (d) { return d.wafers; }),
    byCause: A.byCause, byProduct: A.byProduct
  };

  // 모달 표용 lot 정렬: FAB In(FAB Out 임박순) → FAB Out → EDS → PKG → 출하 → Scrap
  var ORDER = { fabin: 0, fabout: 1, eds: 2, pkg: 3, ship: 4, scrap: 5 };
  R.tableLots = function (inc) {
    return inc.lots.slice().sort(function (a, b) {
      return ORDER[a.stage] - ORDER[b.stage] || (a.stage === 'fabin' ? a.etaDays - b.etaDays : b.prog - a.prog) || (a.lotid < b.lotid ? -1 : 1);
    });
  };
  // lot 의 FAB Out 표기: FAB 내 = 'D-n', 이후 = '완료 MM-DD', Scrap = '-'
  R.lotOut = function (l) {
    if (l.stage === 'fabin') return { dn: R.dn(l.etaDays), date: l.fabOut, done: false };
    if (l.stage === 'scrap') return { dn: '-', date: '', done: false };
    return { dn: '완료', date: l.fabOut, done: true };
  };

  // 모달 뼈대: root(.hidden 속성 사용)에 html 을 넣고 닫기 처리(닫기 버튼·바깥 클릭·Esc). 스타일은 각 시안이 직접 가진다.
  var last = null;
  R.openModal = function (root, html) {
    last = document.activeElement;
    root.innerHTML = html; root.hidden = false; document.body.style.overflow = 'hidden';
    var body = root.querySelector('[data-scroll]'); if (body) body.scrollTop = 0;
    var x = root.querySelector('[data-close]'); if (x) x.focus();
  };
  R.closeModal = function (root) {
    root.hidden = true; root.innerHTML = ''; document.body.style.overflow = '';
    if (last && last.focus) last.focus();
  };
  R.bindModal = function (root) {
    root.addEventListener('click', function (e) { if (e.target === root || e.target.closest('[data-close]')) R.closeModal(root); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !root.hidden) R.closeModal(root); });
  };
  window.R78 = R;
})();
