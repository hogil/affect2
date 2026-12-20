/* z-series shared helpers: KPI numbers + modal (report/actions/metrics/enlarged graphic/lot table). Depends on data.js (DATA) and wave.js (Wave). */
(function () {
  var D = window.DATA, I = D.incidents;
  var COL = { scrap: '#e5484d', fabin: '#f2a93b', fabout: '#3b82f6', eds: '#8b5cf6', pkg: '#ec4899', ship: '#22c55e', good: '#14b8a6' };
  var LAB = { scrap: 'Scrap', fabin: 'FAB In', fabout: 'FAB Out', eds: 'EDS', pkg: 'PKG', ship: '출하' };
  var KEYS = ['scrap', 'fabin', 'fabout', 'eds', 'pkg', 'ship'];
  var num = function (n) { return Number(n).toLocaleString('en-US'); };
  function counts(i) {
    var h = 0, p = 0;
    i.lots.forEach(function (l) { if (l.status === 'HOLD') h++; if (l.prio === 'P1') p++; });
    return { hold: h, p1: p };
  }
  function lead(i) {
    if (!i.lead) return { lot: null, d: '이탈', soon: false, n: null, date: '-' };
    var n = i.leadEta;
    return { lot: i.lead.lotid, d: n <= 0 ? 'D-day' : 'D-' + n, soon: n <= 3, n: n, date: i.lead.fabOut };
  }
  var A = D.agg;
  var k = {
    count: A.count, target: A.target, scrap: A.scrap, risk: A.risk, hold: A.holdLots, p1: A.p1Lots,
    soon: I.filter(function (i) { var l = lead(i); return l.soon; }).length,
    good: A.good, causes: A.byCause, products: A.byProduct, due: A.due, stages: A.stageTotals
  };
  var css = '.zm-back{position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;background:var(--zm-shade,rgba(0,0,0,.55));opacity:0;transition:opacity .25s}' +
    '.zm-back.on{opacity:1}.zm{position:relative;width:1560px;height:940px;display:flex;flex-direction:column;background:var(--zm-bg,#fff);color:var(--zm-ink,#111);font-family:var(--zm-font,sans-serif);border:var(--zm-border,1px solid #888);border-radius:var(--zm-r,0);box-shadow:0 30px 90px rgba(0,0,0,.5);transform:translateY(18px) scale(.97);transition:transform .3s cubic-bezier(.2,.8,.2,1);overflow:hidden}' +
    '.zm-back.on .zm{transform:none}.zm-x{position:absolute;right:16px;top:12px;width:38px;height:38px;border:1px solid var(--zm-rule,#888);background:transparent;color:inherit;font-size:22px;cursor:pointer;border-radius:var(--zm-r,0)}' +
    '.zm-h{display:flex;align-items:flex-end;gap:24px;padding:22px 72px 14px 30px;border-bottom:1px solid var(--zm-rule,#888)}.zm-h .t{font-family:var(--zm-hf,inherit);font-size:30px;font-weight:var(--zm-hw,700);line-height:1.1}' +
    '.zm-h .s{font-size:14px;color:var(--zm-mut,#666);margin-top:6px}.zm-h .dd{margin-left:auto;text-align:right;font-family:var(--zm-hf,inherit)}.zm-h .dd b{display:block;font-size:46px;line-height:1;color:var(--zm-acc,#d00)}.zm-h .dd span{font-size:13px;color:var(--zm-mut,#666)}' +
    '.zm-top{display:grid;grid-template-columns:960px 1fr;gap:26px;padding:16px 30px;border-bottom:1px solid var(--zm-rule,#888)}.zm-g{height:340px;position:relative;overflow:hidden}' +
    '.zm-r h4{margin:0 0 5px;font-size:13px;letter-spacing:.08em;color:var(--zm-mut,#666);font-weight:700}.zm-r p{margin:0 0 10px;font-size:15px;line-height:1.5}.zm-r ul{margin:0 0 10px;padding-left:18px;font-size:15px;line-height:1.5}' +
    '.zm-m{display:grid;grid-template-columns:repeat(6,1fr);gap:6px 12px;padding:10px 30px;border-bottom:1px solid var(--zm-rule,#888)}.zm-m div{font-size:12px;color:var(--zm-mut,#666)}.zm-m b{display:block;font-size:20px;color:var(--zm-ink,#111);font-family:var(--zm-hf,inherit)}' +
    '.zm-t{flex:1;overflow:auto;padding:0 30px 14px}.zm-t table{width:100%;border-collapse:collapse;font-size:14px}.zm-t th{position:sticky;top:0;background:var(--zm-bg,#fff);text-align:left;font-size:12px;color:var(--zm-mut,#666);padding:8px 6px;border-bottom:1px solid var(--zm-ink,#111)}' +
    '.zm-t td{padding:5px 6px;border-bottom:1px solid var(--zm-rule,#ccc);font-variant-numeric:tabular-nums}.zm-t i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}';
  function ensureCss() { if (document.getElementById('zm-css')) return; var s = document.createElement('style'); s.id = 'zm-css'; s.textContent = css; document.head.appendChild(s); }
  function close() { var b = document.querySelector('.zm-back'); if (b) { b.classList.remove('on'); setTimeout(function () { b.remove(); }, 250); } }
  function modal(inc, draw) {
    ensureCss(); var old = document.querySelector('.zm-back'); if (old) old.remove();
    var ld = lead(inc), c = counts(inc), S = inc.states;
    var lots = inc.lots.slice().sort(function (a, b) { return b.prog - a.prog; });
    var met = [['대상 wafer', num(inc.target)], ['Scrap', num(S.scrap)], ['FAB In', num(S.fabin)], ['FAB Out 이후', num(S.fabout + S.eds + S.pkg + S.ship)], ['HOLD / P1', c.hold + ' / ' + c.p1], ['양호 wafer', num(inc.goodWafers)]];
    var rows = lots.map(function (l) {
      var d = l.etaDays === null ? '-' : (l.etaDays > 0 ? 'D-' + l.etaDays : 'D+' + (-l.etaDays));
      return '<tr><td>' + l.lotid + '</td><td>' + l.wf + '</td><td><i style="background:' + COL[l.stage] + '"></i>' + LAB[l.stage] + '</td><td>' + (l.step || l.kind || '-') + '</td><td>' + l.prog.toFixed(1) + '</td><td>' + (l.fabOut || '-') + '</td><td>' + d + '</td><td>' + (l.status || '-') + '</td><td>' + (l.prio || '-') + '</td></tr>';
    }).join('');
    var b = document.createElement('div'); b.className = 'zm-back';
    b.innerHTML = '<div class="zm"><button class="zm-x" aria-label="닫기">×</button>' +
      '<div class="zm-h"><div><div class="t">' + inc.id + '  ' + inc.title + '</div><div class="s">' + inc.sev + ' · ' + inc.product + ' · ' + inc.line + ' · ' + inc.gen + ' · 원인 ' + inc.cause + ' · step ' + inc.steps.join(', ') + '</div></div>' +
      '<div class="dd"><b>' + ld.d + '</b><span>선두 ' + (ld.lot || '없음') + (ld.lot ? ' · FAB Out ' + ld.date : '') + '</span></div></div>' +
      '<div class="zm-top"><div class="zm-g"></div><div class="zm-r"><h4>보고서 요약</h4><p>' + inc.report + '</p><h4>조치</h4><ul>' + inc.actions.map(function (a) { return '<li>' + a + '</li>'; }).join('') + '</ul></div></div>' +
      '<div class="zm-m">' + met.map(function (m) { return '<div>' + m[0] + '<b>' + m[1] + '</b></div>'; }).join('') + '</div>' +
      '<div class="zm-t"><table><thead><tr><th>Lot</th><th>Wafer</th><th>단계</th><th>Step</th><th>진행도</th><th>FAB Out</th><th>D-day</th><th>상태</th><th>우선</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    document.body.appendChild(b);
    b.addEventListener('click', function (e) { if (e.target === b || e.target.classList.contains('zm-x')) close(); });
    var g = b.querySelector('.zm-g'); draw(g, inc, 960, 340);
    requestAnimationFrame(function () { b.classList.add('on'); });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  window.Z = { COL: COL, LAB: LAB, KEYS: KEYS, num: num, counts: counts, lead: lead, k: k, modal: modal, close: close };
})();
