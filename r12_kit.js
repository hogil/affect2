/* r12_kit.js — r01/r02 공용 헬퍼 (상태 팔레트, 사고별 집계, 전체 집계, 모달 셸). data.js 는 읽기만 한다.
   계산식(DESIGN_BRIEF_12): 제품 총 물량 = target + goodWafers, 비중 = target / 총 물량,
   첫/마지막 FAB Out = stage==='fabin' lot 의 etaDays 최소/최대, 도래 일정 = 일자별(D+0~D+20) wafer 합. */
(function () {
  var D = window.DATA, R = {}, cache = {};
  R.ORDER = ['fabin', 'fabout', 'eds', 'pkg', 'ship', 'scrap'];
  R.LABEL = { scrap: 'Scrap', fabin: 'FAB In', fabout: 'FAB Out', eds: 'EDS', pkg: 'PKG', ship: '출하' };
  R.PAL = { scrap: '#e5484d', fabin: '#2f9fdc', fabout: '#f0a30f', eds: '#14a38b', pkg: '#c4579f', ship: '#4ea64f' };
  R.GROUPS = [
    { key: 'in', label: 'FAB 내', states: ['fabin'] },
    { key: 'out', label: 'FAB Out 이후', states: ['fabout', 'eds', 'pkg', 'ship'] },
    { key: 'scrap', label: 'Scrap', states: ['scrap'] }
  ];
  R.DAYS = 21;       // D+0 ~ D+20
  R.SOON = 3;        // 임박 기준: 첫 FAB Out ≤ 3일

  R.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  R.n = function (v) { return Number(v).toLocaleString('en-US'); };
  R.pct = function (v) { return Math.round(v * 100); };
  R.dn = function (n) { return n === null || n === undefined ? '-' : (n <= 0 ? 'D-DAY' : 'D-' + n); };
  R.sumStates = function (S, keys) { return keys.reduce(function (a, k) { return a + S[k]; }, 0); };

  function byEta(a, b) { return a.etaDays - b.etaDays || b.wf - a.wf || (a.lotid < b.lotid ? -1 : 1); }

  // 사고 1건 분석값
  R.stat = function (i) {
    if (cache[i.id]) return cache[i.id];
    var S = i.states, total = i.target + i.goodWafers;
    var fab = i.lots.filter(function (l) { return l.stage === 'fabin'; }).sort(byEta);
    var daily = [], dailyLots = [], d;
    for (d = 0; d < R.DAYS; d++) { daily.push(0); dailyLots.push([]); }
    fab.forEach(function (l) { var k = Math.min(R.DAYS - 1, Math.max(0, l.etaDays)); daily[k] += l.wf; dailyLots[k].push(l); });
    var first = fab[0] || null, last = fab[fab.length - 1] || null;
    var st = {
      inc: i, total: total, share: i.target / total, good: i.goodWafers,
      fabin: S.fabin, post: R.sumStates(S, ['fabout', 'eds', 'pkg', 'ship']), scrap: S.scrap,
      fab: fab, daily: daily, dailyLots: dailyLots, first: first, last: last,
      firstEta: first ? first.etaDays : null, lastEta: last ? last.etaDays : null,
      hold: i.lots.filter(function (l) { return l.status === 'HOLD'; }).length,
      p1: i.lots.filter(function (l) { return l.prio === 'P1'; }).length,
      maxDay: Math.max.apply(null, daily)
    };
    st.imminent = st.firstEta !== null && st.firstEta <= R.SOON;
    cache[i.id] = st;
    return st;
  };

  // 전체 집계
  R.agg = function () {
    if (cache.__agg) return cache.__agg;
    var inc = D.incidents, st = inc.map(R.stat), a = { st: st };
    a.target = st.reduce(function (s, x) { return s + x.inc.target; }, 0);
    a.good = st.reduce(function (s, x) { return s + x.good; }, 0);
    a.total = a.target + a.good;
    a.fabin = st.reduce(function (s, x) { return s + x.fabin; }, 0);
    a.lots = inc.reduce(function (s, x) { return s + x.lots.length; }, 0);
    a.fabLots = st.reduce(function (s, x) { return s + x.fab.length; }, 0);
    a.imminent = st.filter(function (x) { return x.imminent; }).length;
    a.maxTotal = Math.max.apply(null, st.map(function (x) { return x.total; }));
    a.maxIncDay = Math.max.apply(null, st.map(function (x) { return x.maxDay; }));
    a.daily = [];
    for (var d = 0; d < R.DAYS; d++) a.daily.push(st.reduce(function (s, x) { return s + x.daily[d]; }, 0));
    a.maxDay = Math.max.apply(null, a.daily);
    function group(keyFn) {
      var m = {};
      st.forEach(function (x) { var k = keyFn(x.inc), r = m[k] = m[k] || { name: k, n: 0, target: 0, fabin: 0 }; r.n++; r.target += x.inc.target; r.fabin += x.fabin; });
      return Object.keys(m).map(function (k) { return m[k]; }).sort(function (p, q) { return q.target - p.target; });
    }
    a.byCause = group(function (i) { return i.cause; });
    a.byProduct = group(function (i) { return i.product; });
    cache.__agg = a;
    return a;
  };

  // lot 표 정렬: FAB 내(남은 일수 짧은 순) → FAB Out → EDS → PKG → 출하 → Scrap
  R.lotsSorted = function (i) {
    var rank = {}; R.ORDER.forEach(function (k, n) { rank[k] = n; });
    return i.lots.slice().sort(function (a, b) {
      if (a.stage !== b.stage) return rank[a.stage] - rank[b.stage];
      return a.stage === 'fabin' ? byEta(a, b) : b.prog - a.prog;
    });
  };
  R.lotCount = function (i, key) { return i.lots.filter(function (l) { return l.stage === key; }).length; };
  // FAB Out 시점 문구: FAB 내 = D-n, 이미 지난 lot = n일 전
  R.etaText = function (l) {
    if (l.stage === 'scrap') return '-';
    if (l.stage === 'fabin') return R.dn(l.etaDays);
    return Math.abs(l.etaDays) + '일 전';
  };

  // 모달 셸: 오버레이/ESC/바깥 클릭/포커스 순환만 담당, 내용·스타일은 각 시안이 정한다.
  R.modal = function (cls) {
    var ov = document.createElement('div'), box, prev = null;
    ov.className = cls + '-ov'; ov.hidden = true;
    ov.innerHTML = '<div class="' + cls + '" role="dialog" aria-modal="true" tabindex="-1"></div>';
    document.body.appendChild(ov);
    box = ov.firstChild;
    function close() { if (ov.hidden) return; ov.hidden = true; document.body.style.overflow = ''; if (prev && prev.focus) prev.focus(); }
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    box.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', function (e) {
      if (ov.hidden) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      var f = box.querySelectorAll('button,[href],[tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
    return {
      box: box,
      open: function (html, from) {
        prev = from || document.activeElement; box.innerHTML = html; ov.hidden = false; document.body.style.overflow = 'hidden';
        box.scrollTop = 0; var c = box.querySelector('[data-close]'); if (c) c.focus();
      },
      close: close
    };
  };

  window.R12 = R;
})();
