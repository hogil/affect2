/* z03/z04 공용(신규): 모달 뼈대 + KPI SVG 빌더 + lot 유틸. data.js/wave.js/w_common.js 는 수정 없이 사용. */
(function () {
  var D = window.DATA, W = window.W, A = D.agg;
  var Z = {}, f = function (v) { return v.toFixed(1); };
  var CACHE = {};
  Z.wave = function (inc) { return CACHE[inc.id] || (CACHE[inc.id] = Wave.compute(inc)); };
  Z.isPost = function (l, fo) { return l.stage === 'fabout' || l.stage === 'eds' || l.stage === 'pkg' || l.stage === 'ship' || l.prog >= fo; };
  Z.idx = function (d, prog, fo) { return Math.max(0, Math.min(d.xs.length - 1, Math.round(prog / fo * (d.xs.length - 1)))); };
  Z.rnd = function (seed) { var s = seed | 0; return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  Z.hash = function (str) { var h = 7; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return h; };

  function T(x, y, s, size, fill, anchor, p, w) {
    return '<text x="' + f(x) + '" y="' + f(y) + '" font-size="' + size + '" fill="' + fill + '" text-anchor="' + (anchor || 'start') + '" font-family="' + p.font + '"' + (w ? ' font-weight="' + w + '"' : '') + '>' + W.esc(s) + '</text>';
  }
  function hbars(rows, w, h, p, lw) {
    var mx = Math.max.apply(null, rows.map(function (r) { return r.target; })), n = rows.length, lh = (h - 4) / n, s = '';
    rows.forEach(function (r, i) {
      var y = 2 + i * lh, bw = (w - lw - 44) * r.target / mx;
      s += T(0, y + lh * 0.68, r.name, 11.5, p.ink, 'start', p) +
        '<rect x="' + lw + '" y="' + f(y + lh * 0.18) + '" width="' + f(bw) + '" height="' + f(lh * 0.56) + '" fill="' + p.bar + '" opacity=".85"/>' +
        '<rect x="' + lw + '" y="' + f(y + lh * 0.18) + '" width="' + f(bw * r.scrap / r.target) + '" height="' + f(lh * 0.56) + '" fill="' + p.hot + '"/>' +
        T(lw + bw + 4, y + lh * 0.68, r.target, 11.5, p.mut, 'start', p);
    });
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + s + '</svg>';
  }
  Z.kpiCause = function (w, h, p) { return hbars(A.byCause, w, h, p, 86); };
  Z.kpiProduct = function (w, h, p) { return hbars(A.byProduct.slice(0, 5), w, h, p, 66); };
  Z.kpiRatio = function (w, h, p) {
    var tot = A.good + A.target, pc = A.good / tot, r = Math.min(w, h) / 2 - 8, cx = w / 2, cy = h / 2, C = 2 * Math.PI * r;
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + f(r) + '" fill="none" stroke="' + p.hot + '" stroke-width="' + f(r * 0.3) + '" opacity=".85"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + f(r) + '" fill="none" stroke="' + p.good + '" stroke-width="' + f(r * 0.3) + '" stroke-dasharray="' + f(C * pc) + ' ' + f(C) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>' +
      T(cx, cy + 2, Math.round(pc * 100) + '%', Math.max(14, r * 0.42), p.ink, 'middle', p, 700) +
      T(cx, cy + 2 + Math.max(11, r * 0.26), '양호 ' + A.good.toLocaleString(), Math.max(9, r * 0.18), p.mut, 'middle', p) + '</svg>';
  };
  Z.kpiSched = function (w, h, p) {
    var due = A.due, mx = Math.max.apply(null, due.map(function (d) { return d.wafers; })) || 1, n = due.length, bw = w / n, bh = h - 34, s = '';
    due.forEach(function (d, i) {
      var hh = d.wafers / mx * bh, soon = i <= 3;
      s += '<rect x="' + f(i * bw + 1) + '" y="' + f(bh - hh + 2) + '" width="' + f(bw - 2) + '" height="' + f(Math.max(hh, d.wafers ? 1 : 0)) + '" fill="' + (soon ? p.hot : p.bar) + '"' + (soon ? '' : ' opacity=".8"') + '/>';
    });
    [0, 5, 10, 15, 20].forEach(function (t) { s += T(t * bw + bw / 2, bh + 13, 'D-' + t, 10, p.mut, 'middle', p); });
    var tot = A.stageTotals.reduce(function (a, b) { return a + b.wafers; }, 0), x = 0;
    A.stageTotals.forEach(function (st) {
      var ww = st.wafers / tot * w; if (ww <= 0) return;
      s += '<rect x="' + f(x) + '" y="' + (h - 11) + '" width="' + f(ww) + '" height="9" fill="' + W.COL[st.key] + '"/>'; x += ww;
    });
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + s + '</svg>';
  };
  Z.kpiNums = function () {
    var K = W.kpi();
    return [['사고', K.count + '건'], ['대상 wafer', K.target.toLocaleString()], ['Scrap', K.scrap.toLocaleString()], ['잔여 위험', K.risk.toLocaleString()],
      ['HOLD lot', K.hold], ['P1 lot', K.p1], ['임박(≤3일)', K.soon + '건'], ['오늘', D.today]];
  };

  Z.modal = function (inc, graphic) {
    var ov = document.getElementById('ov'), L = W.lead(inc);
    ov.innerHTML = '<div class="mdl"><button class="mx" aria-label="닫기">×</button>' +
      '<div class="mh"><span class="msev s-' + inc.sev + '">' + inc.sev + '</span><h2>' + inc.id + ' · ' + W.esc(inc.title) + '</h2>' +
      '<p>' + W.esc(inc.cause) + ' · ' + inc.line + ' / ' + inc.gen + ' · ' + inc.product + ' · 선두 ' + (L.lot ? L.lot + ' <b class="' + (L.soon ? 'soon' : '') + '">' + L.d + '</b>' : L.d) + '</p></div>' +
      '<div class="mbody"><div class="ml"><div class="mg">' + graphic + '</div><div class="mt">' + W.table(inc) + '</div></div>' +
      '<div class="mr">' + W.body(inc) + '</div></div></div>';
    ov.classList.add('on');
    ov.querySelector('.mx').onclick = Z.close;
  };
  Z.close = function () { document.getElementById('ov').classList.remove('on'); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') Z.close(); });
  document.addEventListener('click', function (e) { if (e.target && e.target.id === 'ov') Z.close(); });
  window.Z = Z;
})();
