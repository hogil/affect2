/* q56_kit.js — q05/q06 공용 헬퍼 (색, 사고 통계, 모달 연결). data.js/wave.js/z78_common.js 는 읽기만 한다. z78_common.js 뒤에 로드. */
(function () {
  var D = window.DATA, Z = window.Z78, Q = {};
  Q.K = ['scrap', 'fabin', 'fabout', 'eds', 'pkg', 'ship'];
  Q.KO = { scrap: 'Scrap', fabin: 'FAB In', fabout: 'FAB Out', eds: 'EDS', pkg: 'PKG', ship: '출하' };
  Q.C = { scrap: '#c8243c', fabin: '#2f6fd0', fabout: '#e8a317', eds: '#7a4fc2', pkg: '#1b9aa6', ship: '#2e9b57' };
  Q.esc = Z.esc; Q.dday = Z.dday; Q.imm = Z.imminent;
  Q.med = function (a) { if (!a.length) return 0; var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  Q.stat = function (inc) {
    var st = inc.states, r = {};
    r.reached = { fabin: inc.target, fabout: st.fabout + st.eds + st.pkg + st.ship, eds: st.eds + st.pkg + st.ship, pkg: st.pkg + st.ship, ship: st.ship };
    var inP = inc.lots.map(function (l) { return l.prog; }), gP = inc.goodLots.map(function (l) { return l.prog; });
    r.medInc = Q.med(inP); r.medGood = Q.med(gP); r.gap = r.medInc - r.medGood;
    r.minInc = Math.min.apply(null, inP); r.maxInc = Math.max.apply(null, inP);
    r.minGood = gP.length ? Math.min.apply(null, gP) : 0; r.maxGood = gP.length ? Math.max.apply(null, gP) : 0;
    r.hold = Z.hold(inc); r.p1 = Z.p1(inc); r.scrapPct = inc.scrap / inc.target * 100;
    var m = {}; inc.lots.forEach(function (l) { m[l.kind] = (m[l.kind] || 0) + l.wf; });
    r.steps = Object.keys(m).map(function (k) { return { name: k, wf: m[k], share: m[k] / inc.target * 100 }; }).sort(function (a, b) { return b.wf - a.wf; });
    return r;
  };
  Q.kpi = Z.kpi;
  Q.open = function (inc, fn) { return Z.modal(inc, { graphic: fn }); };
  window.Q56 = Q;
})();
