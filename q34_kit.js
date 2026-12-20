/* q34_kit.js — q03/q04 공용: squarify, 상태 팔레트, 집계 헬퍼. data.js/wave.js/z78_common.js 는 읽기만 한다. */
(function () {
  var D = window.DATA, Q = {};
  Q.KEYS = ['scrap', 'fabin', 'fabout', 'eds', 'pkg', 'ship'];
  Q.LABEL = { scrap: 'Scrap', fabin: 'FAB In', fabout: 'FAB Out', eds: 'EDS', pkg: 'PKG', ship: '출하' };
  Q.VIVID = { scrap: '#d6455a', fabin: '#3d73d6', fabout: '#eba21c', eds: '#8656c4', pkg: '#1b9a88', ship: '#3a4256' };
  Q.PASTEL = { scrap: '#f4a3ad', fabin: '#a9c7f7', fabout: '#fbd98a', eds: '#cdb2ee', pkg: '#a2dccf', ship: '#b9c0d0' };
  Q.INK = { scrap: '#7d1220', fabin: '#17407f', fabout: '#7a5200', eds: '#4a2377', pkg: '#0b5c51', ship: '#3a4358' };
  Q.NS = 'http://www.w3.org/2000/svg';
  Q.inc = D.incidents;
  Q.eta = function (l) { return l.etaDays === null ? '-' : (l.etaDays > 0 ? 'D-' + l.etaDays : l.etaDays === 0 ? 'D-DAY' : 'D+' + (-l.etaDays)); };
  Q.share = function (i) { return i.target / (i.target + i.goodWafers); };
  Q.prodShare = function (i) { var t = 0, s = 0; Q.inc.forEach(function (x) { t += x.target; if (x.product === i.product) s += x.target; }); return s / t; };
  Q.causeShare = function (i) { var t = 0, s = 0; Q.inc.forEach(function (x) { t += x.target; if (x.cause === i.cause) s += x.target; }); return s / t; };
  /* squarified treemap. items:[{v,...}] -> 같은 객체에 x,y,w,h 를 채워 반환 */
  Q.squarify = function (items, x, y, w, h) {
    var arr = items.filter(function (d) { return d.v > 0; }).sort(function (a, b) { return b.v - a.v; });
    var total = arr.reduce(function (a, d) { return a + d.v; }, 0); if (!total) return [];
    var scale = w * h / total; arr.forEach(function (d) { d.a = d.v * scale; });
    var out = [];
    function worst(row, side) { var s = row.reduce(function (a, d) { return a + d.a; }, 0), mx = Math.max.apply(null, row.map(function (d) { return d.a; })), mn = Math.min.apply(null, row.map(function (d) { return d.a; })); return Math.max(side * side * mx / (s * s), s * s / (side * side * mn)); }
    function layout(row, side) {
      var s = row.reduce(function (a, d) { return a + d.a; }, 0), t = s / side, p = 0;
      row.forEach(function (d) { var l = d.a / t; if (w >= h) { d.x = x; d.y = y + p; d.w = t; d.h = l; } else { d.x = x + p; d.y = y; d.w = l; d.h = t; } p += l; out.push(d); });
      if (w >= h) { x += t; w -= t; } else { y += t; h -= t; }
    }
    var row = [], i = 0;
    while (i < arr.length) {
      var side = Math.min(w, h), d = arr[i];
      if (!row.length || worst(row.concat([d]), side) <= worst(row, side)) { row.push(d); i++; }
      else { layout(row, side); row = []; }
    }
    if (row.length) layout(row, Math.min(w, h));
    return out;
  };
  Q.el = function (tag, attrs, parent, text) {
    var e = document.createElementNS(Q.NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e); return e;
  };
  /* KPI 집계 */
  Q.kpi = function () {
    var A = D.agg, I = Q.inc, soon = I.filter(function (i) { return i.leadEta !== null && i.leadEta <= 3; });
    return { A: A, causes: A.byCause, prods: A.byProduct.slice(0, 4), soon: soon, stages: A.stageTotals, due: A.due,
      hold: A.holdLots, p1: A.p1Lots, good: A.good, target: A.target, scrap: A.scrap };
  };
  window.Q34 = Q;
})();
