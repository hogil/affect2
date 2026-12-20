/* p12_kit.js — p01/p02 공용 헬퍼 (상태색, 해시, lot 분할). data.js/wave.js 는 읽기만 한다. */
(function () {
  var P = {};
  P.COL = { scrap: '#d6453d', fabin: '#e8a21c', fabout: '#3b82f6', eds: '#8b5cf6', pkg: '#ec4899', ship: '#1fa35c', good: '#17a398' };
  P.LAB = { scrap: 'Scrap', fabin: 'FAB In', fabout: 'FAB Out', eds: 'EDS', pkg: 'PKG', ship: '출하' };
  P.hash = function (s, salt) {
    var h = 2166136261 ^ (salt || 0);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 100000) / 100000;
  };
  P.mix = function (hex, to, t) {
    var a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16), o = 0;
    for (var s = 16; s >= 0; s -= 8) o |= Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s;
    return '#' + ('000000' + o.toString(16)).slice(-6);
  };
  // FAB 안(acc: scrap 제외 / scrap) · FAB Out 이후(post) · 양호 lot 분할 — Wave.compute 와 같은 기준
  P.parts = function (inc) {
    var fo = inc.fabOut, POST = { fabout: 1, eds: 1, pkg: 1, ship: 1 }, r = { acc: [], scrap: [], post: [], good: [], goodPost: 0 };
    inc.lots.forEach(function (l) {
      if (POST[l.stage] || l.prog >= fo) r.post.push(l);
      else if (l.stage === 'scrap') r.scrap.push(l); else r.acc.push(l);
    });
    (inc.goodLots || []).forEach(function (l) { if (l.prog < fo) r.good.push(l); else r.goodPost += l.wf; });
    return r;
  };
  P.postSum = function (inc) {
    var o = { fabout: 0, eds: 0, pkg: 0, ship: 0 };
    P.parts(inc).post.forEach(function (l) { o[POSTKEY(l)] += l.wf; });
    return o;
  };
  function POSTKEY(l) { return { eds: 'eds', pkg: 'pkg', ship: 'ship' }[l.stage] || 'fabout'; }
  window.P12 = P;
})();
