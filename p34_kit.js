/* p34_kit.js — p03/p04 공용 헬퍼: 밀도 빈 샘플링 + KPI 4종 SVG. data.js/wave.js 는 읽기만 한다.
   KPI 색은 페이지가 CSS 변수(--k-ink --k-sub --k-line --k-bar --k-panel --k-font --k-head)로 정한다. */
(function () {
  var D = window.DATA, K = {};
  K.C = { scrap: '#e5484d', fabin: '#f2a93b', fabout: '#3b82f6', eds: '#8b5cf6', pkg: '#ec4899', ship: '#22c55e', good: '#14b8a6' };
  K.imminent = function (i) { return i.leadEta !== null && i.leadEta <= 3; };
  K.dday = function (i) { return i.lead ? (i.leadEta <= 0 ? 'D-DAY' : 'D-' + i.leadEta) : '선두 이탈'; };
  K.hold = function (i) { return i.lots.filter(function (l) { return l.status === 'HOLD'; }).length; };
  K.p1 = function (i) { return i.lots.filter(function (l) { return l.prio === 'P1'; }).length; };
  // n개 빈(0..fabOut 균등). acc/scr/good 은 공통 최대 M 으로 0..1 정규화, cnt=빈별 FAB 내 lot 수, post=FAB Out 이후 wafer
  K.bins = function (inc, n) {
    var w = Wave.compute(inc, { n: 240 }), fo = inc.fabOut, o = { n: n, fo: fo, acc: [], scr: [], good: [], cnt: [], post: w.post, M: 1 }, i, M = 0;
    for (i = 0; i < n; i++) {
      var k = Math.round((i + 0.5) / n * 239);
      o.acc.push(w.inc[k]); o.scr.push(w.scrap[k]); o.good.push(w.good[k]); o.cnt.push(0);
      M = Math.max(M, w.inc[k] + w.scrap[k], w.good[k]);
    }
    o.M = M || 1;
    for (i = 0; i < n; i++) { o.acc[i] /= o.M; o.scr[i] /= o.M; o.good[i] /= o.M; }
    inc.lots.forEach(function (l) {
      if (l.stage === 'fabout' || l.stage === 'eds' || l.stage === 'pkg' || l.stage === 'ship' || l.prog >= fo) return;
      o.cnt[Math.min(n - 1, Math.floor(l.prog / fo * n))]++;
    });
    return o;
  };
  var CSS = '.p34k-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;height:100%}' +
    '.p34k{background:var(--k-panel);border:var(--k-border,1px solid var(--k-line));border-radius:var(--k-radius,10px);padding:8px 12px 6px;min-width:0;display:flex;flex-direction:column;box-shadow:var(--k-shadow,none);font-family:var(--k-font,inherit)}' +
    '.p34k h5{margin:0 0 2px;font-size:15px;font-family:var(--k-head,inherit);color:var(--k-ink);letter-spacing:.02em;display:flex;justify-content:space-between;align-items:baseline}' +
    '.p34k h5 small{font-size:11px;color:var(--k-sub);font-weight:600}.p34k svg{flex:1;min-height:0;width:100%;display:block}' +
    '.p34k text{font-family:var(--k-font,inherit)}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  var f = function (v) { return v.toFixed(1); };
  function bars(rows, W, H) { // rows: [name, total, scrap]
    var max = Math.max.apply(null, rows.map(function (r) { return r[1]; })), rh = H / rows.length, lw = 76, vw = 38, s = '';
    rows.forEach(function (r, i) {
      var y = i * rh + rh * .16, h = rh * .68, bw = (W - lw - vw) * r[1] / max;
      s += '<text x="0" y="' + f(y + h * .78) + '" font-size="12.5" font-weight="700" style="fill:var(--k-ink)">' + r[0] + '</text>' +
        '<rect x="' + lw + '" y="' + f(y) + '" width="' + f(bw) + '" height="' + f(h) + '" rx="3" style="fill:var(--k-bar)"/>';
      if (r[2]) s += '<rect x="' + lw + '" y="' + f(y) + '" width="' + f(bw * r[2] / r[1]) + '" height="' + f(h) + '" rx="3" fill="' + K.C.scrap + '"/>';
      s += '<text x="' + f(lw + bw + 5) + '" y="' + f(y + h * .78) + '" font-size="12" font-weight="700" style="fill:var(--k-sub)">' + r[1] + '</text>';
    });
    return s;
  }
  // el 안에 KPI 4종을 그린다
  K.kpi = function (el) {
    var A = D.agg, I = D.incidents, soon = I.filter(K.imminent).length, W = 420, H = 118, s = '';
    var cause = A.byCause.map(function (c) { return [c.name.split('/')[0].split(' ')[0], c.target, c.scrap]; });
    var prod = A.byProduct.slice(0, 4).map(function (c) { return [c.name, c.target, c.scrap]; });
    var tot = A.target + A.good, gp = A.good / tot, R = 40, C = 2 * Math.PI * R, h4 = '';
    h4 += '<div class="p34k"><h5>원인별 사고 <small>wafer · 빨강=Scrap</small></h5><svg viewBox="0 0 ' + W + ' ' + H + '">' + bars(cause, W, H) + '</svg></div>';
    h4 += '<div class="p34k"><h5>제품 TOP 4 <small>wafer · 빨강=Scrap</small></h5><svg viewBox="0 0 ' + W + ' ' + H + '">' + bars(prod, W, H) + '</svg></div>';
    s = '<circle cx="62" cy="59" r="' + R + '" fill="none" stroke="' + K.C.fabin + '" stroke-width="20"/>' +
      '<circle cx="62" cy="59" r="' + R + '" fill="none" stroke="' + K.C.good + '" stroke-width="20" stroke-dasharray="' + f(C * gp) + ' ' + f(C) + '" transform="rotate(-90 62 59)"/>' +
      '<text x="62" y="65" font-size="19" font-weight="800" text-anchor="middle" style="fill:var(--k-ink)">' + Math.round(gp * 100) + '%</text>' +
      '<rect x="140" y="22" width="12" height="12" rx="3" fill="' + K.C.fabin + '"/><text x="160" y="33" font-size="13" font-weight="700" style="fill:var(--k-ink)">사고 ' + A.target.toLocaleString() + ' wafer</text>' +
      '<rect x="140" y="50" width="12" height="12" rx="3" fill="' + K.C.good + '"/><text x="160" y="61" font-size="13" font-weight="700" style="fill:var(--k-ink)">양호 ' + A.good.toLocaleString() + ' wafer</text>' +
      '<text x="140" y="92" font-size="12" style="fill:var(--k-sub)">사고 : 양호 = 1 : ' + (A.good / A.target).toFixed(2) + ' · Scrap ' + A.scrap + '</text>';
    h4 += '<div class="p34k"><h5>양호 대 사고 <small>양호 비율</small></h5><svg viewBox="0 0 ' + W + ' ' + H + '">' + s + '</svg></div>';
    var sx = 0, tt = A.stageTotals.reduce(function (a, b) { return a + b.wafers; }, 0); s = '';
    A.stageTotals.forEach(function (g) {
      var w = g.wafers / tt * W;
      s += '<rect x="' + f(sx) + '" y="2" width="' + f(w) + '" height="20" fill="' + K.C[g.key] + '"/>';
      if (w > 34) s += '<text x="' + f(sx + w / 2) + '" y="16" font-size="11" font-weight="800" text-anchor="middle" fill="#fff">' + g.wafers + '</text>';
      sx += w;
    });
    var lx = 0; A.stageTotals.forEach(function (g) {
      s += '<rect x="' + f(lx) + '" y="28" width="8" height="8" rx="2" fill="' + K.C[g.key] + '"/><text x="' + f(lx + 11) + '" y="36" font-size="10.5" style="fill:var(--k-sub)">' + g.label + '</text>'; lx += 70;
    });
    var dm = Math.max.apply(null, A.due.map(function (d) { return d.wafers; })) || 1, bw = W / 21;
    A.due.forEach(function (d, i) {
      var h = d.wafers / dm * 50;
      s += '<rect x="' + f(i * bw + 1) + '" y="' + f(100 - h) + '" width="' + f(bw - 2) + '" height="' + f(Math.max(h, 1)) + '" fill="' + (i <= 3 ? K.C.scrap : K.C.fabin) + '"/>';
    });
    s += '<line x1="0" x2="' + W + '" y1="100.5" y2="100.5" style="stroke:var(--k-sub)" stroke-width=".8"/>';
    [0, 3, 10, 20].forEach(function (d) { s += '<text x="' + f(d * bw + bw / 2) + '" y="113" font-size="10" text-anchor="middle" style="fill:var(--k-sub)">D-' + d + '</text>'; });
    s += '<text x="' + W + '" y="52" font-size="12" font-weight="800" text-anchor="end" fill="' + K.C.scrap + '">임박(선두 ≤D-3) ' + soon + '건</text>';
    h4 += '<div class="p34k"><h5>단계 분포 · FAB Out 일정 <small>wafer / D-day</small></h5><svg viewBox="0 0 ' + W + ' ' + H + '">' + s + '</svg></div>';
    el.innerHTML = '<div class="p34k-grid">' + h4 + '</div>';
  };
  window.P34 = K;
})();
