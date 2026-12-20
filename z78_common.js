/* z78_common.js — z07/z08 공용 헬퍼 (집계, 모달). data.js/wave.js 는 읽기만 한다. 모달 색/서체는 페이지가 CSS 변수(--m-*)로 정한다. */
(function () {
  var D = window.DATA, Z = {};
  var STAGE_KO = {}; D.stages.forEach(function (s) { STAGE_KO[s.key] = s.label; });
  Z.hold = function (i) { return i.lots.filter(function (l) { return l.status === 'HOLD'; }).length; };
  Z.p1 = function (i) { return i.lots.filter(function (l) { return l.prio === 'P1'; }).length; };
  Z.imminent = function (i) { return i.leadEta !== null && i.leadEta <= 3; };
  Z.dday = function (i) { return i.lead ? (i.leadEta <= 0 ? 'D-DAY' : 'D-' + i.leadEta) : '선두 이탈'; };
  Z.post = function (i) { return i.states.fabout + i.states.eds + i.states.pkg + i.states.ship; };
  Z.kpi = function () {
    var A = D.agg, I = D.incidents;
    return { cause: A.byCause, product: A.byProduct.slice(0, 4), good: A.good, target: A.target, stage: A.stageTotals, due: A.due,
      nums: { count: A.count, target: A.target, scrap: A.scrap, risk: A.risk, hold: A.holdLots, p1: A.p1Lots, soon: I.filter(Z.imminent).length } };
  };
  Z.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  Z.lotRows = function (inc) {
    return inc.lots.slice().sort(function (a, b) { return b.prog - a.prog; }).map(function (l) {
      var eta = l.etaDays === null ? '-' : (l.etaDays > 0 ? 'D-' + l.etaDays : l.etaDays === 0 ? 'D-DAY' : 'D+' + (-l.etaDays));
      return '<tr class="' + (l.status === 'HOLD' ? 'hold' : '') + (inc.lead && l.lotid === inc.lead.lotid ? ' lead' : '') + '"><td>' + l.lotid + '</td><td>' + l.wf + '</td><td>' + STAGE_KO[l.stage] +
        '</td><td>' + (l.step || '-') + '</td><td>' + l.prog.toFixed(1) + '</td><td>' + (l.fabOut || '-') + '</td><td>' + eta + '</td><td>' + (l.status || '-') + '</td><td>' + (l.prio || '-') + '</td></tr>';
    }).join('');
  };
  var CSS = '.zm-back{position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;background:var(--m-back,rgba(0,0,0,.6));opacity:0;transition:opacity .22s}' +
    '.zm-back.on{opacity:1}.zm-card{width:1560px;height:900px;background:var(--m-bg);color:var(--m-ink);border:var(--m-border,1px solid var(--m-line));border-radius:var(--m-radius,12px);box-shadow:var(--m-shadow,0 30px 80px rgba(0,0,0,.5));display:grid;grid-template-columns:1fr 600px;grid-template-rows:auto 1fr;gap:0 24px;padding:22px 28px;position:relative;font-family:var(--m-font);transform:translateY(24px) scale(.96);transition:transform .28s cubic-bezier(.2,.9,.3,1.2)}' +
    '.zm-back.on .zm-card{transform:none}.zm-head{grid-column:1/3;display:flex;align-items:baseline;gap:16px;border-bottom:1px solid var(--m-line);padding-bottom:10px;margin-bottom:12px}' +
    '.zm-head h2{margin:0;font-family:var(--m-head,inherit);font-size:30px;font-weight:700}.zm-head .id{font-size:20px;color:var(--m-acc)}.zm-head .meta{color:var(--m-sub);font-size:15px}.zm-head .dd{margin-left:auto;margin-right:46px;font-size:28px;font-weight:700;color:var(--m-acc);font-family:var(--m-head,inherit)}' +
    '.zm-x{position:absolute;top:14px;right:18px;width:34px;height:34px;border:1px solid var(--m-line);border-radius:50%;background:transparent;color:var(--m-ink);font-size:20px;cursor:pointer;line-height:1}' +
    '.zm-l{display:flex;flex-direction:column;gap:12px;min-height:0}.zm-gfx{border:1px solid var(--m-line);border-radius:8px;overflow:hidden;background:var(--m-gfx,transparent);flex:0 0 auto}' +
    '.zm-tiles{display:grid;grid-template-columns:repeat(7,1fr);gap:8px}.zm-tile{border:1px solid var(--m-line);border-radius:8px;padding:6px 8px}.zm-tile b{display:block;font-size:24px;font-family:var(--m-head,inherit)}.zm-tile span{font-size:12px;color:var(--m-sub)}' +
    '.zm-txt{display:grid;grid-template-columns:1fr 1fr;gap:16px;font-size:15px;line-height:1.55}.zm-txt h4{margin:0 0 4px;font-size:14px;color:var(--m-acc);letter-spacing:.04em}.zm-txt ul{margin:0;padding-left:18px}' +
    '.zm-r{min-height:0;display:flex;flex-direction:column}.zm-r h4{margin:0 0 6px;font-size:14px;color:var(--m-acc)}.zm-tb{overflow:auto;border:1px solid var(--m-line);border-radius:8px;flex:1}' +
    '.zm-tb table{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}.zm-tb th{position:sticky;top:0;background:var(--m-bg);text-align:left;padding:5px 6px;border-bottom:1px solid var(--m-line);color:var(--m-sub);font-weight:600}' +
    '.zm-tb td{padding:3px 6px;border-bottom:1px solid var(--m-line)}.zm-tb tr.hold td{color:var(--m-hold,#e5484d);font-weight:700}.zm-tb tr.lead td{background:var(--m-leadbg,rgba(255,255,255,.08))}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  Z.modal = function (inc, opts) {
    var back = document.createElement('div'); back.className = 'zm-back';
    var tiles = [['대상 wafer', inc.target], ['Scrap', inc.scrap], ['잔여 위험', inc.risk], ['양호 wafer', inc.goodWafers], ['HOLD lot', Z.hold(inc)], ['P1 lot', Z.p1(inc)], ['FAB Out 이후', Z.post(inc)]];
    back.innerHTML = '<div class="zm-card" role="dialog"><button class="zm-x" aria-label="닫기">×</button>' +
      '<div class="zm-head"><span class="id">' + inc.id + '</span><h2>' + Z.esc(inc.title) + '</h2><span class="meta">' + inc.sev + ' · ' + inc.cause + ' · ' + inc.line + ' ' + inc.gen + ' · ' + inc.product + ' · FAB Out ' + inc.fabOut.toFixed(1) + '</span>' +
      '<span class="dd">' + (inc.lead ? '선두 ' + inc.lead.lotid + ' ' : '') + Z.dday(inc) + '</span></div>' +
      '<div class="zm-l"><div class="zm-gfx"></div><div class="zm-tiles">' + tiles.map(function (t) { return '<div class="zm-tile"><b>' + t[1] + '</b><span>' + t[0] + '</span></div>'; }).join('') + '</div>' +
      '<div class="zm-txt"><div><h4>보고서</h4>' + Z.esc(inc.report) + '</div><div><h4>조치</h4><ul>' + inc.actions.map(function (a) { return '<li>' + Z.esc(a) + '</li>'; }).join('') + '</ul></div></div></div>' +
      '<div class="zm-r"><h4>전체 lot (' + inc.lots.length + '건, 진행도 순)</h4><div class="zm-tb"><table><thead><tr><th>Lot</th><th>wf</th><th>단계</th><th>Step</th><th>진행도</th><th>FAB Out</th><th>D-day</th><th>상태</th><th>우선</th></tr></thead><tbody>' + Z.lotRows(inc) + '</tbody></table></div></div></div>';
    document.body.appendChild(back);
    var g = opts.graphic(inc), box = back.querySelector('.zm-gfx');
    if (typeof g === 'string') box.innerHTML = g; else box.appendChild(g);
    function close() { back.classList.remove('on'); document.removeEventListener('keydown', key); setTimeout(function () { back.remove(); }, 250); }
    function key(e) { if (e.key === 'Escape') close(); }
    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    back.querySelector('.zm-x').onclick = close; document.addEventListener('keydown', key);
    requestAnimationFrame(function () { back.classList.add('on'); });
    return back;
  };
  window.Z78 = Z;
})();
