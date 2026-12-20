/* p78_kit.js — p07/p08 공용 헬퍼 (밀도 프로파일, 난수, 사후 버킷). data.js/wave.js/z78_common.js 는 읽기만 한다. */
(function () {
  var P = {};
  P.rng = function (seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  P.seed = function (s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
  var POST = { fabout: 1, eds: 1, pkg: 1, ship: 1 };
  // FAB 안(scrap+fabin, prog<fabOut) lot
  P.fabLots = function (inc) { return inc.lots.filter(function (l) { return !POST[l.stage] && l.prog < inc.fabOut; }); };
  // 스택 프로파일: scrap(아래) + 사고 물량(위), 양호 — 모두 같은 최대값으로 0..1 정규화. n 샘플, x=fabOut*i/(n-1)
  P.profile = function (inc, n) {
    var d = Wave.compute(inc, { n: n }), mx = 0, i;
    for (i = 0; i < n; i++) mx = Math.max(mx, d.inc[i] + d.scrap[i], d.good[i]);
    mx = mx || 1;
    return { n: n, fo: inc.fabOut, scrap: d.scrap.map(function (v) { return v / mx; }), inc: d.inc.map(function (v) { return v / mx; }),
      good: d.good.map(function (v) { return v / mx; }), post: d.post };
  };
  // 사후 버킷 스택 [{k, wf}] (fabout,eds,pkg,ship 순)
  P.postList = function (inc) {
    var p = Wave.compute(inc, { n: 4 }).post;
    return ['fabout', 'eds', 'pkg', 'ship'].map(function (k) { return { k: k, wf: p[k] }; });
  };
  P.leadFrac = function (inc) { return inc.lead && inc.lead.prog < inc.fabOut ? inc.lead.prog / inc.fabOut : null; };
  window.P78 = P;
})();
