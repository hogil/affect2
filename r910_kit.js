/* r910_kit.js — r09/r10 공용 헬퍼. data.js/wave.js/z78_common.js 는 읽기만 한다.
   파생 수치(물량·위치·FAB Out 일정)와 모달 껍데기만 제공하고, 모양(CSS)은 각 페이지가 정한다. */
(function () {
  var D = window.DATA, R = {};
  R.DAYS = 21;       // 도래 일정 D+0 ~ D+20
  R.IMMINENT = 3;    // 임박 기준: 첫 FAB Out ≤ 3일
  R.ST = { scrap: '#d61f26', fabin: '#e8a010', fabout: '#2f6fe0', eds: '#8a4fd6', pkg: '#e0359a', ship: '#25a24f' };
  R.STAGE_KO = {};
  D.stages.forEach(function (s) { R.STAGE_KO[s.key] = s.label; });

  R.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  R.n = function (v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  R.pct = function (x) { return Math.round(x * 100); };
  /* etaDays: 양수=FAB Out까지 남은 일수, 0=오늘, 음수=FAB Out 후 경과 */
  R.dn = function (e) { return e > 0 ? 'D-' + e : e === 0 ? 'D-DAY' : 'D+' + (-e); };
  R.dateAt = function (n) {
    var p = D.todayFull.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setDate(d.getDate() + n); return D.fmtDate(d);
  };

  function emptyDaily() { var a = []; for (var i = 0; i < R.DAYS; i++) a.push(0); return a; }

  R.derive = function (inc) {
    var s = inc.states, total = inc.target + inc.goodWafers;
    var fab = inc.lots.filter(function (l) { return l.stage === 'fabin'; })
      .sort(function (a, b) { return a.etaDays - b.etaDays || (a.lotid < b.lotid ? -1 : 1); });
    var daily = emptyDaily();
    fab.forEach(function (l) { if (l.etaDays >= 0 && l.etaDays < R.DAYS) daily[l.etaDays] += l.wf; });
    var first = fab[0] || null, last = fab[fab.length - 1] || null;
    var firstSame = first ? fab.filter(function (l) { return l.etaDays === first.etaDays; }) : [];
    return {
      inc: inc, id: inc.id, total: total, target: inc.target, good: inc.goodWafers, pct: inc.target / total,
      fabin: s.fabin, out: s.fabout + s.eds + s.pkg + s.ship, scrap: s.scrap,
      fabLots: fab, first: first, last: last, firstEta: first ? first.etaDays : null, lastEta: last ? last.etaDays : null,
      firstN: firstSame.length, firstWf: firstSame.reduce(function (a, l) { return a + l.wf; }, 0),
      daily: daily,
      hold: inc.lots.filter(function (l) { return l.status === 'HOLD'; }).length,
      p1: inc.lots.filter(function (l) { return l.prio === 'P1'; }).length,
      imminent: !!first && first.etaDays <= R.IMMINENT
    };
  };

  function sumInto(g, x) {
    g.count++; g.lots += x.inc.lots.length; g.target += x.target; g.good += x.good; g.total += x.total;
    g.fabin += x.fabin; g.out += x.out; g.scrap += x.scrap;
    x.daily.forEach(function (v, i) { g.daily[i] += v; });
    if (x.imminent) g.imminent.push(x);
  }
  function blank(name) { return { name: name, count: 0, lots: 0, target: 0, good: 0, total: 0, fabin: 0, out: 0, scrap: 0, daily: emptyDaily(), imminent: [] }; }

  R.totals = function (items) { var g = blank('전체'); items.forEach(function (x) { sumInto(g, x); }); return g; };
  R.groups = function (items, keyFn) {
    var m = {};
    items.forEach(function (x) { var k = keyFn(x.inc); sumInto(m[k] = m[k] || blank(k), x); });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.target - a.target; });
  };
  R.cum = function (daily, n) { var s = 0; for (var i = 0; i <= n && i < daily.length; i++) s += daily[i]; return s; };

  /* 모달 lot 표 정렬: FAB 내(남은 일수 짧은 순) → FAB Out 이후(경과 짧은 순) → Scrap */
  R.lotRows = function (inc) {
    var rank = { fabin: 0, fabout: 1, eds: 1, pkg: 1, ship: 1, scrap: 2 };
    return inc.lots.slice().sort(function (a, b) {
      var ra = rank[a.stage], rb = rank[b.stage];
      if (ra !== rb) return ra - rb;
      if (ra === 0) return a.etaDays - b.etaDays || (a.lotid < b.lotid ? -1 : 1);
      if (ra === 1) return b.etaDays - a.etaDays || (a.lotid < b.lotid ? -1 : 1);
      return a.lotid < b.lotid ? -1 : 1;
    });
  };

  /* 모달 껍데기: cls 는 백드롭 클래스(페이지 CSS 가 .cls.on 으로 표시). [data-close] 클릭·배경 클릭·Esc 로 닫힘. */
  R.openModal = function (cls, html) {
    var back = document.createElement('div'); back.className = cls; back.innerHTML = html;
    document.body.appendChild(back); document.body.style.overflow = 'hidden';
    function close() {
      back.classList.remove('on'); document.removeEventListener('keydown', key); document.body.style.overflow = '';
      setTimeout(function () { back.remove(); }, 180);
    }
    function key(e) { if (e.key === 'Escape') close(); }
    back.addEventListener('click', function (e) { if (e.target === back || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', key);
    requestAnimationFrame(function () { back.classList.add('on'); });
    return back;
  };

  window.R910 = R;
})();
