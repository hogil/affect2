/* r34_kit.js — r03/r04 공용 헬퍼 (집계, 사고별 통계, 모달 열기/닫기). data.js 는 읽기만 한다.
   계산식은 DESIGN_BRIEF_12.md 를 따른다: 제품 총 물량 = target + goodWafers, FAB Out까지 = fabin lot 의 etaDays. */
(function () {
  var D = window.DATA, R = {};
  R.KEYS = ['scrap', 'fabin', 'fabout', 'eds', 'pkg', 'ship'];
  R.LABEL = { scrap: 'Scrap', fabin: 'FAB In', fabout: 'FAB Out', eds: 'EDS', pkg: 'PKG', ship: '출하' };
  R.DAYS = 21;
  R.IMMINENT = 3;

  R.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  R.n = function (v) { return Number(v).toLocaleString('en-US'); };
  R.pct = function (v, d) { return (v * 100).toFixed(d === undefined ? 0 : d) + '%'; };
  R.dn = function (d) { return d <= 0 ? 'D-DAY' : 'D-' + d; };

  var base = new Date(2026, 11, 19), WD = ['일', '월', '화', '수', '목', '금', '토'];
  R.day = function (n) {
    var d = new Date(base); d.setDate(d.getDate() + n);
    return { md: D.fmtDate(d), dow: WD[d.getDay()], weekend: d.getDay() === 0 || d.getDay() === 6, first: d.getDate() === 1 };
  };

  // 사고 1건 통계 (캐시)
  R.stat = function (inc) {
    if (inc._r34) return inc._r34;
    var fab = inc.lots.filter(function (l) { return l.stage === 'fabin'; }).sort(function (a, b) { return a.etaDays - b.etaDays || a.lotid.localeCompare(b.lotid); });
    var byDay = Array.apply(null, Array(R.DAYS)).map(function () { return { wf: 0, lots: [] }; });
    fab.forEach(function (l) { if (l.etaDays >= 0 && l.etaDays < R.DAYS) { byDay[l.etaDays].wf += l.wf; byDay[l.etaDays].lots.push(l); } });
    var s = inc.states, total = inc.target + inc.goodWafers;
    var out = s.fabout + s.eds + s.pkg + s.ship;
    inc._r34 = {
      fab: fab, byDay: byDay, total: total, share: inc.target / total,
      fabin: s.fabin, out: out, scrap: s.scrap,
      first: fab[0] || null, last: fab[fab.length - 1] || null,
      firstEta: fab.length ? fab[0].etaDays : null, lastEta: fab.length ? fab[fab.length - 1].etaDays : null,
      hold: inc.lots.filter(function (l) { return l.status === 'HOLD'; }).length,
      p1: inc.lots.filter(function (l) { return l.prio === 'P1'; }).length,
      imminent: fab.length > 0 && fab[0].etaDays <= R.IMMINENT,
      firstWf: byDay[fab.length ? fab[0].etaDays : 0].wf
    };
    return inc._r34;
  };

  // 임박순 정렬 (첫 FAB Out 오름차순, 동률은 사고 물량 큰 순)
  R.sorted = D.incidents.slice().sort(function (a, b) {
    var x = R.stat(a), y = R.stat(b);
    return (x.firstEta === null ? 99 : x.firstEta) - (y.firstEta === null ? 99 : y.firstEta) || b.target - a.target;
  });

  var sum = function (arr, f) { return arr.reduce(function (a, x) { return a + f(x); }, 0); };
  var inc = D.incidents;
  R.agg = {
    count: inc.length,
    target: D.agg.target,
    total: D.agg.target + D.agg.good,
    good: D.agg.good,
    fabin: sum(inc, function (i) { return i.states.fabin; }),
    out: sum(inc, function (i) { return R.stat(i).out; }),
    scrap: D.agg.scrap,
    lots: sum(inc, function (i) { return i.lots.length; }),
    imminent: inc.filter(function (i) { return R.stat(i).imminent; }).length,
    hold: D.agg.holdLots, p1: D.agg.p1Lots,
    due: D.agg.due.map(function (d) { return d.wafers; }),
    byCause: D.agg.byCause, byProduct: D.agg.byProduct
  };
  R.agg.dueMax = Math.max.apply(null, R.agg.due);
  R.agg.first = Math.min.apply(null, inc.map(function (i) { return R.stat(i).firstEta; }));
  R.agg.last = Math.max.apply(null, inc.map(function (i) { return R.stat(i).lastEta; }));

  // lot 표용: FAB In 은 FAB Out 임박순, 이후 FAB Out→출하 순, Scrap 마지막
  R.lotRows = function (i) {
    var order = { fabin: 0, fabout: 1, eds: 2, pkg: 3, ship: 4, scrap: 5 };
    return i.lots.slice().sort(function (a, b) { return order[a.stage] - order[b.stage] || (a.etaDays === null ? 0 : a.etaDays) - (b.etaDays === null ? 0 : b.etaDays) || a.lotid.localeCompare(b.lotid); });
  };

  // 모달: 호스트 노드(.m-host)에 렌더. 배경 클릭·ESC·닫기 버튼으로 닫는다.
  R.modal = function (host, render, openCls) {
    var last = null;
    function close() { host.classList.remove(openCls); host.innerHTML = ''; document.body.style.overflow = ''; if (last && last.focus) last.focus(); }
    function open(id, from) {
      var i = D.incidents.filter(function (x) { return x.id === id; })[0]; if (!i) return;
      last = from || null;
      host.innerHTML = render(i);
      host.classList.add(openCls);
      document.body.style.overflow = 'hidden';
      var body = host.querySelector('[data-scroll]'); if (body) body.scrollTop = 0;
      var cb = host.querySelector('[data-close]'); if (cb) cb.focus();
    }
    host.addEventListener('click', function (e) { if (e.target === host || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && host.classList.contains(openCls)) close(); });
    return { open: open, close: close };
  };

  window.R34 = R;
})();
