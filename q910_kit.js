/* q910_kit.js — q09/q10 전용 헬퍼: 지표 계산, 팔레트, KPI 4종 SVG. data.js/wave.js/z78_common.js 는 읽기만 한다. */
(function () {
  var D = window.DATA, Q = {};
  var KEYS = ['scrap', 'fabin', 'fabout', 'eds', 'pkg', 'ship'];
  var LBL = { scrap: 'Scrap', fabin: 'FAB In', fabout: 'FAB Out', eds: 'EDS', pkg: 'PKG', ship: '출하' };
  Q.KEYS = KEYS; Q.LBL = LBL;
  Q.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  Q.dday = function (n) { return n === null || n === undefined ? '-' : n <= 0 ? 'D-DAY' : 'D-' + n; };
  var sum = function (a, f) { return a.reduce(function (s, x) { return s + f(x); }, 0); };

  // 사고 1건의 분석 지표 (레이더 6축의 원값과 0..1 정규화)
  Q.metrics = function (inc) {
    if (inc._m) return inc._m;
    var fab = inc.lots.filter(function (l) { return l.stage === 'fabin'; });
    var hold = inc.lots.filter(function (l) { return l.status === 'HOLD'; });
    var p1 = inc.lots.filter(function (l) { return l.prio === 'P1'; });
    var live = inc.lots.filter(function (l) { return l.stage !== 'scrap'; });
    var w = sum(live, function (l) { return l.wf; });
    var incMean = w ? sum(live, function (l) { return l.prog * l.wf; }) / w : 0;
    var goodMean = inc.goodLots.length ? sum(inc.goodLots, function (l) { return l.prog; }) / inc.goodLots.length : incMean;
    var scrapRate = inc.scrap / inc.target;
    var holdRate = fab.length ? hold.length / fab.length : 0;
    var p1Rate = fab.length ? p1.length / fab.length : 0;
    var leadEta = inc.lead ? inc.leadEta : null;
    var gap = goodMean - incMean;
    var clamp = function (x) { return Math.max(0, Math.min(1, x)); };
    var m = {
      hold: hold.length, p1: p1.length, fabLots: fab.length, incMean: incMean, goodMean: goodMean, gap: gap, scrapRate: scrapRate, leadEta: leadEta,
      holdRate: holdRate, p1Rate: p1Rate,
      axes: [
        { k: 'prog', name: '진행도', raw: incMean.toFixed(0) + '%', v: clamp(incMean / 100) },
        { k: 'scrap', name: 'Scrap률', raw: (scrapRate * 100).toFixed(0) + '%', v: clamp(scrapRate / 0.3) },
        { k: 'hold', name: 'HOLD', raw: hold.length + '/' + fab.length, v: clamp(holdRate / 0.25) },
        { k: 'p1', name: 'P1', raw: p1.length + '/' + fab.length, v: clamp(p1Rate / 0.4) },
        { k: 'lead', name: '선두 지연', raw: leadEta === null ? '이탈' : Q.dday(leadEta), v: leadEta === null ? 0 : clamp(leadEta / 20) },
        { k: 'gap', name: '양호 격차', raw: (gap >= 0 ? '-' : '+') + Math.abs(gap).toFixed(0) + 'p', v: clamp(gap / 25) }
      ]
    };
    inc._m = m; return m;
  };
  Q.imminent = function (i) { return i.leadEta !== null && i.leadEta <= 3; };
  Q.nImminent = function () { return D.incidents.filter(Q.imminent).length; };

  // 제품군/원인 쏠림 한 줄 요약: 같은 제품의 다른 사고와 같은 원인의 다른 사고 수
  Q.skew = function (inc) {
    var sameP = D.incidents.filter(function (i) { return i.product === inc.product; });
    var sameC = D.incidents.filter(function (i) { return i.cause === inc.cause; });
    return { product: inc.product, pShare: sum(sameP, function (i) { return i.target; }) / D.agg.target, pN: sameP.length,
      cause: inc.cause, cShare: sum(sameC, function (i) { return i.target; }) / D.agg.target, cN: sameC.length };
  };

  var f = function (x) { return Math.round(x * 10) / 10; };
  // KPI 4종 (SVG 문자열). P = 팔레트 {ink, sub, line, acc, bad, s:{...}, base}
  function txt(x, y, s, size, fill, anchor, weight) {
    return '<text x="' + f(x) + '" y="' + f(y) + '" font-size="' + size + '" fill="' + fill + '" text-anchor="' + (anchor || 'start') + '"' + (weight ? ' font-weight="' + weight + '"' : '') + '>' + Q.esc(s) + '</text>';
  }
  Q.kpiCause = function (w, h, P) {
    var rows = D.agg.byCause, n = rows.length, rh = h / n, max = Math.max.apply(null, rows.map(function (r) { return r.target; })), lw = 92, bw = w - lw - 46, o = '';
    rows.forEach(function (r, i) {
      var y = i * rh, bh = rh * 0.52, L = r.target / max * bw, sc = r.scrap / max * bw;
      o += txt(0, y + rh * 0.62, r.name, 13, P.ink) + '<rect x="' + lw + '" y="' + f(y + rh * 0.2) + '" width="' + f(L) + '" height="' + f(bh) + '" rx="2" fill="' + P.base + '"/>' +
        '<rect x="' + lw + '" y="' + f(y + rh * 0.2) + '" width="' + f(sc) + '" height="' + f(bh) + '" rx="2" fill="' + P.s.scrap + '"/>' +
        txt(lw + L + 5, y + rh * 0.62, r.target, 13, P.sub);
    });
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + o + '</svg>';
  };
  Q.kpiProduct = function (w, h, P) {
    var rows = D.agg.byProduct.slice(0, 4), n = rows.length, rh = h / n, max = rows[0].target, lw = 74, bw = w - lw - 40, o = '';
    rows.forEach(function (r, i) {
      var y = i * rh, bh = rh * 0.5, x = lw, inc = D.incidents.filter(function (a) { return a.product === r.name; });
      o += txt(0, y + rh * 0.62, r.name, 13, P.ink);
      KEYS.forEach(function (k) {
        var v = sum(inc, function (a) { return a.states[k]; }) / max * bw;
        if (v > 0) o += '<rect x="' + f(x) + '" y="' + f(y + rh * 0.2) + '" width="' + f(v) + '" height="' + f(bh) + '" fill="' + P.s[k] + '"/>';
        x += v;
      });
      o += txt(x + 5, y + rh * 0.62, r.target, 13, P.sub);
    });
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + o + '</svg>';
  };
  Q.kpiRatio = function (w, h, P) {
    var A = D.agg, tot = A.target + A.good, pi = A.target / tot, R = Math.min(w * 0.42, h * 0.4), cx = w / 2, cy = R + 6, r = R * 0.68, o = '', a0 = -Math.PI / 2, a1 = a0 + pi * Math.PI * 2;
    function arc(a, b, col) {
      var large = b - a > Math.PI ? 1 : 0;
      return '<path d="M' + f(cx + R * Math.cos(a)) + ' ' + f(cy + R * Math.sin(a)) + ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + f(cx + R * Math.cos(b)) + ' ' + f(cy + R * Math.sin(b)) +
        ' L' + f(cx + r * Math.cos(b)) + ' ' + f(cy + r * Math.sin(b)) + ' A' + r + ' ' + r + ' 0 ' + large + ' 0 ' + f(cx + r * Math.cos(a)) + ' ' + f(cy + r * Math.sin(a)) + ' Z" fill="' + col + '"/>';
    }
    o += arc(a0, a1, P.acc) + arc(a1, a0 + Math.PI * 2 - 0.0001, P.base);
    o += txt(cx, cy + 2, Math.round(pi * 100) + '%', 30, P.ink, 'middle', 700) + txt(cx, cy + 20, '사고 wafer', 12, P.sub, 'middle');
    var y = cy + R + 24;
    o += '<rect x="6" y="' + (y - 11) + '" width="11" height="11" fill="' + P.acc + '"/>' + txt(22, y, '사고 ' + A.target.toLocaleString(), 13, P.ink) +
      '<rect x="' + (w / 2 + 6) + '" y="' + (y - 11) + '" width="11" height="11" fill="' + P.base + '"/>' + txt(w / 2 + 22, y, '양호 ' + A.good.toLocaleString(), 13, P.ink);
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + o + '</svg>';
  };
  Q.kpiStage = function (w, h, P) {
    var T = D.agg.stageTotals, tot = sum(T, function (t) { return t.wafers; }), x = 0, o = '', bh = 20, i;
    T.forEach(function (t) { var v = t.wafers / tot * w; o += '<rect x="' + f(x) + '" y="0" width="' + f(v) + '" height="' + bh + '" fill="' + P.s[t.key] + '"/>'; x += v; });
    T.forEach(function (t, k) {
      var cx = (k % 2) * (w / 2), cy = bh + 18 + Math.floor(k / 2) * 16;
      o += '<rect x="' + cx + '" y="' + (cy - 10) + '" width="10" height="10" fill="' + P.s[t.key] + '"/>' + txt(cx + 14, cy, t.label + ' ' + t.wafers, 12, P.ink);
    });
    var top = bh + 86, hh = h - top - 20, due = D.agg.due, mx = Math.max.apply(null, due.map(function (d) { return d.wafers; })) || 1, bw = w / due.length;
    o += txt(0, top - 4, 'FAB Out 도래 wafer (오늘~D-20)', 12, P.sub);
    for (i = 0; i < due.length; i++) {
      var bh2 = due[i].wafers / mx * hh, hot = i <= 3;
      o += '<rect x="' + f(i * bw + 1) + '" y="' + f(top + hh - bh2) + '" width="' + f(bw - 2) + '" height="' + f(bh2) + '" fill="' + (hot ? P.bad : P.s.fabin) + '"/>';
    }
    o += '<line x1="' + f(4 * bw) + '" x2="' + f(4 * bw) + '" y1="' + top + '" y2="' + (top + hh + 4) + '" stroke="' + P.sub + '" stroke-dasharray="3 2"/>' +
      txt(0, h - 4, '임박 ' + Q.nImminent() + '건 (선두 ≤D-3)', 13, P.bad, 'start', 700) + txt(w, h - 4, 'D-20', 11, P.sub, 'end');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + o + '</svg>';
  };
  Q.stageBar = function (inc, w, h, P, gap) {
    var x = 0, o = '', g = gap || 0;
    KEYS.forEach(function (k) { var v = inc.states[k] / inc.target * (w - g * 5); if (v > 0) { o += '<rect x="' + f(x) + '" y="0" width="' + f(v) + '" height="' + h + '" fill="' + P.s[k] + '"/>'; x += v + g; } });
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + o + '</svg>';
  };
  window.Q910 = Q;
})();
