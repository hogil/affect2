/* q12_kit.js — q01/q02 공용 헬퍼 (팔레트, 집계, KPI 4종 SVG). data.js 는 읽기만 한다. */
(function () {
  var D = window.DATA, Q = {};
  Q.KEYS = ['scrap', 'fabin', 'fabout', 'eds', 'pkg', 'ship'];
  Q.LABEL = { scrap: 'Scrap', fabin: 'FAB In', fabout: 'FAB Out', eds: 'EDS', pkg: 'PKG', ship: '출하' };
  Q.PAL = {
    light: { scrap: '#e5484d', fabin: '#2f7df6', fabout: '#f59e0b', eds: '#0d9488', pkg: '#8b5cf6', ship: '#16a34a' },
    dark: { scrap: '#ff4d6a', fabin: '#38bdf8', fabout: '#ffb020', eds: '#2dffc4', pkg: '#c084fc', ship: '#8dff4f' }
  };
  Q.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  Q.mean = function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; };
  Q.imminent = function (i) { return i.leadEta !== null && i.leadEta <= 3; };
  Q.dday = function (i) { return i.lead ? (i.leadEta <= 0 ? 'D-DAY' : 'D-' + i.leadEta) : '-'; };
  Q.hold = function (i) { return i.lots.filter(function (l) { return l.status === 'HOLD'; }).length; };
  Q.p1 = function (i) { return i.lots.filter(function (l) { return l.prio === 'P1'; }).length; };
  Q.share = function (list, name) { var r = list.filter(function (x) { return x.name === name; })[0]; return r ? r.target / D.agg.target : 0; };
  // 사고 1건 분석값: FAB 내 lot, 양호 대비 진행도 격차, step 쏠림
  Q.stat = function (inc) {
    var fo = inc.fabOut, fab = inc.lots.filter(function (l) { return l.stage === 'fabin'; });
    var gm = Q.mean(inc.goodLots.map(function (g) { return Math.min(g.prog, fo); }));
    var im = Q.mean(fab.map(function (l) { return l.prog; }));
    var sm = {}; inc.lots.forEach(function (l) { if (l.step) sm[l.step] = (sm[l.step] || 0) + l.wf; });
    var steps = Object.keys(sm).map(function (k) { return { step: k, wf: sm[k] }; }).sort(function (a, b) { return b.wf - a.wf; });
    var tot = steps.reduce(function (a, s) { return a + s.wf; }, 0);
    return { fab: fab, goodMean: gm, incMean: im, delta: im - gm, steps: steps, stepTotal: tot };
  };
  function stackBy(keyFn) {
    var m = {};
    D.incidents.forEach(function (i) {
      var k = keyFn(i), r = m[k] = m[k] || { name: k, n: 0, s: { scrap: 0, fabin: 0, fabout: 0, eds: 0, pkg: 0, ship: 0 }, t: 0 };
      r.n++; Q.KEYS.forEach(function (s) { r.s[s] += i.states[s]; r.t += i.states[s]; });
    });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.t - a.t; });
  }
  // KPI 4종: 각 {w,h} SVG 문자열 배열. th = {ink, sub, line, bar, good, hot, font, bg}
  Q.kpi = function (th, w, h) {
    var P = Q.PAL[th.mode], out = [];
    function T(x, y, s, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" fill="' + (o.fill || th.ink) + '" font-size="' + (o.size || 12) + '" font-weight="' + (o.w || 400) + '" text-anchor="' + (o.a || 'start') + '"' + (o.mono ? ' font-family="' + th.mono + '"' : '') + '>' + Q.esc(s) + '</text>'; }
    function stacked(rows, y0, pitch, labW, maxW, nameFn) {
      var mx = Math.max.apply(null, rows.map(function (r) { return r.t; })), g = '';
      rows.forEach(function (r, k) {
        var y = y0 + k * pitch, x = labW, bh = Math.min(16, pitch - 8);
        g += T(labW - 8, y + bh - 3, nameFn(r), { a: 'end', size: 11.5, fill: th.ink });
        Q.KEYS.forEach(function (s) { var ww = r.s[s] / mx * maxW; if (ww > 0) { g += '<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + ww.toFixed(1) + '" height="' + bh + '" fill="' + P[s] + '"/>'; x += ww; } });
        g += T(x + 6, y + bh - 3, r.t + ' · ' + r.n + '건', { size: 11, fill: th.sub, mono: true });
      });
      return g;
    }
    function frame(title, sub, body) {
      return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" font-family="' + th.font + '">' + T(0, 14, title, { size: 13, w: 700 }) + T(w, 14, sub, { size: 10.5, a: 'end', fill: th.sub }) + body + '</svg>';
    }
    // 1 원인별
    var c = stackBy(function (i) { return i.cause; });
    out.push(frame('원인별 wafer', '색 = 단계', stacked(c, 28, (h - 30) / c.length, 98, w - 98 - 100, function (r) { return r.name; })));
    // 2 제품 TOP
    var p = stackBy(function (i) { return i.product; }).slice(0, 4);
    out.push(frame('제품 TOP', '색 = 단계', stacked(p, 32, (h - 34) / Math.max(p.length, 3), 62, w - 62 - 100, function (r) { return r.name; })));
    // 3 양호 대 사고
    var A = D.agg, tot = A.target + A.good, cx = 62, cy = 98, R = 50, r0 = 33, a0 = -Math.PI / 2, a1 = a0 + A.target / tot * 2 * Math.PI;
    function arc(s, e, col) { var big = e - s > Math.PI ? 1 : 0; return '<path d="M' + (cx + R * Math.cos(s)).toFixed(1) + ' ' + (cy + R * Math.sin(s)).toFixed(1) + ' A' + R + ' ' + R + ' 0 ' + big + ' 1 ' + (cx + R * Math.cos(e)).toFixed(1) + ' ' + (cy + R * Math.sin(e)).toFixed(1) + ' L' + (cx + r0 * Math.cos(e)).toFixed(1) + ' ' + (cy + r0 * Math.sin(e)).toFixed(1) + ' A' + r0 + ' ' + r0 + ' 0 ' + big + ' 0 ' + (cx + r0 * Math.cos(s)).toFixed(1) + ' ' + (cy + r0 * Math.sin(s)).toFixed(1) + ' Z" fill="' + col + '"/>'; }
    var b3 = arc(a0, a1, th.hot) + arc(a1, a0 + 2 * Math.PI - 0.0001, th.good) + T(cx, cy + 5, Math.round(A.target / tot * 100) + '%', { a: 'middle', size: 15, w: 700 }) +
      T(cx, cy + 20, '사고', { a: 'middle', size: 9.5, fill: th.sub });
    b3 += T(134, 44, '사고 ' + A.target, { size: 12, w: 700, fill: th.hot }) + T(134, 60, '양호 ' + A.good, { size: 12, w: 700, fill: th.sub });
    D.incidents.forEach(function (i, k) {
      var x = 134 + (k % 5) * 62, y = 72 + Math.floor(k / 5) * 50, mw = 52, sh = i.target / (i.target + i.goodWafers);
      b3 += T(x, y + 10, i.id.slice(2), { size: 10, fill: th.sub, mono: true });
      b3 += '<rect x="' + x + '" y="' + (y + 15) + '" width="' + (mw * sh).toFixed(1) + '" height="10" fill="' + th.hot + '"/><rect x="' + (x + mw * sh).toFixed(1) + '" y="' + (y + 15) + '" width="' + (mw * (1 - sh)).toFixed(1) + '" height="10" fill="' + th.good + '"/>';
      b3 += T(x, y + 38, Math.round(sh * 100) + '%', { size: 10.5, fill: th.ink, mono: true });
    });
    out.push(frame('양호 대 사고 wafer', '사고 비율', b3));
    // 4 단계분포 + FAB Out 일정
    var st = A.stageTotals, sum = st.reduce(function (a, s) { return a + s.wafers; }, 0), x = 0, b4 = '';
    st.forEach(function (s) { var ww = s.wafers / sum * w; b4 += '<rect x="' + x.toFixed(1) + '" y="26" width="' + ww.toFixed(1) + '" height="20" fill="' + P[s.key] + '"/>'; if (ww > 40) b4 += T(x + ww / 2, 40, s.wafers, { a: 'middle', size: 11, fill: th.mode === 'dark' ? '#071018' : '#fff', w: 700, mono: true }); x += ww; });
    st.forEach(function (s, k) { var lx = (k % 3) * (w / 3), ly = 56 + Math.floor(k / 3) * 14; b4 += '<rect x="' + lx.toFixed(1) + '" y="' + ly + '" width="8" height="8" fill="' + P[s.key] + '"/>' + T(lx + 12, ly + 8, Q.LABEL[s.key] + ' ' + s.wafers, { size: 10.5, fill: th.ink, w: 600 }); });
    var mxd = Math.max.apply(null, A.due.map(function (d) { return d.wafers; })), bw = (w - 6) / 21, base = h - 18, hh = h - 18 - 108;
    A.due.forEach(function (d) { var bh = d.wafers / mxd * hh, hot = d.day <= 3; b4 += '<rect x="' + (3 + d.day * bw).toFixed(1) + '" y="' + (base - bh).toFixed(1) + '" width="' + (bw - 2).toFixed(1) + '" height="' + Math.max(bh, d.wafers ? 1.5 : 0).toFixed(1) + '" fill="' + (hot ? th.hot : P.fabin) + '"' + (hot ? '' : ' opacity=".55"') + '/>'; if (d.day % 5 === 0 || d.day === 3) b4 += T(3 + d.day * bw + (bw - 2) / 2, h - 5, 'D' + (d.day ? '+' + d.day : '0'), { a: 'middle', size: 9.5, fill: th.sub, mono: true }); });
    b4 += '<line x1="' + (3 + 4 * bw - 1) + '" x2="' + (3 + 4 * bw - 1) + '" y1="94" y2="' + base + '" stroke="' + th.hot + '" stroke-dasharray="3 3"/>' + T(3 + 4 * bw + 4, 102, '임박(≤3일) ' + D.incidents.filter(Q.imminent).length + '건', { size: 11, w: 700, fill: th.hot });
    out.push(frame('단계 분포 · FAB Out 일정', '선두 lot 도래 wafer', b4));
    return out;
  };
  window.Q12 = Q;
})();
