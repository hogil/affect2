/* r56_kit.js — r05/r06 공용 헬퍼 (집계, 날짜, 모달 셸). data.js/wave.js 는 읽기만 한다. 스타일은 각 페이지가 정한다. */
(function () {
  var D = window.DATA, R = {};
  R.K = ['scrap', 'fabin', 'fabout', 'eds', 'pkg', 'ship'];
  R.KO = { scrap: 'Scrap', fabin: 'FAB In', fabout: 'FAB Out', eds: 'EDS', pkg: 'PKG', ship: '출하' };
  R.PAST = 10;   // 번업 과거 구간 (오늘-10 ~ 오늘)
  R.FUT = 20;    // 도래 일정 구간 (오늘 ~ 오늘+20)

  R.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  R.n = function (v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  R.pct = function (a, b, d) { return b ? (a / b * 100).toFixed(d || 0) : '0'; };

  var p = D.todayFull.split('-'), T0 = new Date(+p[0], +p[1] - 1, +p[2]);
  R.dateAt = function (off) { var d = new Date(T0); d.setDate(d.getDate() + off); return D.fmtDate(d); };
  // etaDays: 양수=FAB Out까지 남은 일수, 0=오늘, 음수=며칠 전 FAB Out
  R.dlabel = function (e) { return e === null ? '-' : e > 0 ? 'D-' + e : e === 0 ? 'D-DAY' : 'D+' + (-e); };

  R.stat = function (inc) {
    var st = inc.states, s = { inc: inc };
    s.total = inc.target + inc.goodWafers;
    s.share = inc.target / s.total;
    s.fabin = st.fabin; s.scrap = st.scrap;
    s.post = st.fabout + st.eds + st.pkg + st.ship;
    s.fabLots = inc.lots.filter(function (l) { return l.stage === 'fabin'; })
      .sort(function (a, b) { return a.etaDays - b.etaDays || b.prog - a.prog; });
    s.postLots = inc.lots.filter(function (l) { return l.stage !== 'fabin' && l.stage !== 'scrap'; })
      .sort(function (a, b) { return b.etaDays - a.etaDays; });
    s.scrapLots = inc.lots.filter(function (l) { return l.stage === 'scrap'; });
    s.first = s.fabLots[0] || null;
    s.last = s.fabLots[s.fabLots.length - 1] || null;
    s.firstEta = s.first ? s.first.etaDays : null;
    s.lastEta = s.last ? s.last.etaDays : null;
    s.imminent = s.firstEta !== null && s.firstEta <= 3;
    s.daily = []; s.dailyLots = [];
    for (var d = 0; d <= R.FUT; d++) { s.daily.push(0); s.dailyLots.push([]); }
    s.fabLots.forEach(function (l) { if (l.etaDays >= 0 && l.etaDays <= R.FUT) { s.daily[l.etaDays] += l.wf; s.dailyLots[l.etaDays].push(l); } });
    s.hold = inc.lots.filter(function (l) { return l.status === 'HOLD'; }).length;
    s.p1 = inc.lots.filter(function (l) { return l.prio === 'P1'; }).length;
    return s;
  };

  // 일자별 FAB Out 누적 wafer (과거: etaDays<=0 인 FAB Out 이후 lot, 미래: FAB 내 lot 의 도래)
  R.curve = function (inc, from, to) {
    var out = [];
    for (var d = from; d <= to; d++) {
      var c = 0;
      inc.lots.forEach(function (l) { if (l.etaDays !== null && l.etaDays <= d) c += l.wf; });
      out.push(c);
    }
    return out;
  };
  // 일자별 FAB Out wafer (과거 포함, from..to)
  R.perDay = function (inc, from, to) {
    var out = [];
    for (var d = from; d <= to; d++) {
      var c = 0;
      inc.lots.forEach(function (l) { if (l.etaDays === d) c += l.wf; });
      out.push(c);
    }
    return out;
  };

  // 첫 FAB Out 임박 순, 같으면 사고 물량 큰 순
  R.all = function () {
    return D.incidents.map(R.stat).sort(function (a, b) {
      return ((a.firstEta === null) - (b.firstEta === null)) || (a.firstEta - b.firstEta) || (b.inc.target - a.inc.target);
    });
  };

  R.kpi = function () {
    var A = D.agg, all = R.all(), k = {};
    k.count = A.count; k.target = A.target; k.good = A.good; k.total = A.target + A.good;
    k.fabin = 0; k.scrap = A.scrap; k.post = 0;
    all.forEach(function (s) { k.fabin += s.fabin; k.post += s.post; });
    k.soon = all.filter(function (s) { return s.imminent; }).length;
    k.firstEta = Math.min.apply(null, all.map(function (s) { return s.firstEta; }));
    k.due = A.due.map(function (d) { return d.wafers; });
    k.byCause = A.byCause; k.byProduct = A.byProduct;
    k.maxDaily = Math.max.apply(null, all.map(function (s) { return Math.max.apply(null, s.daily); }));
    k.maxTotal = Math.max.apply(null, all.map(function (s) { return s.total; }));
    k.maxTarget = Math.max.apply(null, all.map(function (s) { return s.inc.target; }));
    k.hold = A.holdLots; k.p1 = A.p1Lots;
    return k;
  };

  // 모달 셸: 배경 클릭/Esc/[data-close] 로 닫힘. 내용·스타일은 페이지가 정한다.
  R.modal = function (cls, html) {
    var back = document.createElement('div'), prev = document.activeElement;
    back.className = 'rm-back ' + cls; back.innerHTML = html;
    back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true');
    document.body.appendChild(back);
    function close() {
      back.classList.remove('on'); document.removeEventListener('keydown', key);
      setTimeout(function () { back.remove(); if (prev && prev.focus) prev.focus(); }, 180);
    }
    function key(e) { if (e.key === 'Escape') close(); }
    back.addEventListener('click', function (e) { if (e.target === back || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', key);
    requestAnimationFrame(function () { back.classList.add('on'); var b = back.querySelector('[data-close]'); if (b) b.focus(); });
    return back;
  };

  window.R56 = R;
})();
