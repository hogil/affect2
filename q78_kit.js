/* q78_kit.js — q07/q08 공용: 상태색, 양호 lot 단계 환산, 사고 x 단계 집계. data.js/wave.js/z78_common.js 는 읽기만 한다. */
(function () {
  var D = window.DATA, Q = {};
  Q.KEYS = D.stages.map(function (s) { return s.key; });
  Q.LABEL = {}; D.stages.forEach(function (s) { Q.LABEL[s.key] = s.label; });
  Q.C = { scrap: '#ef4444', fabin: '#3b82f6', fabout: '#eab308', eds: '#22c55e', pkg: '#06b6d4', ship: '#94a3b8' };
  // 양호 lot 은 진행도만 있으므로 data.js 의 단계 구간 기준으로 단계를 환산한다
  Q.goodStage = function (inc, l) {
    var fo = inc.fabOut, p = l.prog, r = 100 - fo;
    return p < fo ? 'fabin' : p < fo + 2.5 ? 'fabout' : p < fo + r * 0.465 ? 'eds' : p < fo + r * 0.8 ? 'pkg' : 'ship';
  };
  Q.goodStages = function (inc) {
    var s = { scrap: 0, fabin: 0, fabout: 0, eds: 0, pkg: 0, ship: 0 };
    inc.goodLots.forEach(function (l) { s[Q.goodStage(inc, l)] += l.wf; }); return s;
  };
  // 행=사고 step, 열=단계. 셀 {wf, hold, p1, lead}
  Q.matrix = function (inc) {
    var rows = inc.steps.map(function (n) { var c = {}; Q.KEYS.forEach(function (k) { c[k] = { wf: 0, hold: 0, p1: 0, lead: false }; }); return { name: n, cells: c, total: 0 }; });
    inc.lots.forEach(function (l) {
      var r = rows[Math.max(0, inc.steps.indexOf(l.kind))], c = r.cells[l.stage];
      c.wf += l.wf; r.total += l.wf; if (l.status === 'HOLD') c.hold++; if (l.prio === 'P1') c.p1++;
      if (inc.lead && l.lotid === inc.lead.lotid) c.lead = true;
    });
    return rows;
  };
  Q.share = function (s) { var t = 0, o = {}; Q.KEYS.forEach(function (k) { t += s[k]; }); Q.KEYS.forEach(function (k) { o[k] = t ? s[k] / t : 0; }); return o; };
  Q.dd = function (e) { return e === null || e === undefined ? '-' : e <= 0 ? 'D-DAY' : 'D-' + e; };
  Q.num = function (inc) { return inc.id.slice(-2); };
  window.Q78 = Q;
})();
