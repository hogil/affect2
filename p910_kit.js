/* p910_kit.js — p09/p10 공용 헬퍼. data.js/wave.js/z78_common.js 는 읽기만 한다. */
(function () {
  var P = {};
  P.ST = { scrap: '#d61f26', fabin: '#e8a010', fabout: '#2f6fe0', eds: '#8a4fd6', pkg: '#e0359a', ship: '#25a24f', good: '#12a3a0' };
  P.f = function (v) { return v.toFixed(1); };
  P.inFab = function (l, fo) { return (l.stage === 'fabin' || l.stage === 'scrap') && l.prog < fo; };
  P.postSum = function (inc) { var d = Wave.compute(inc, { n: 20 }); return d.post; };
  P.sample = function (arr, x, fo) { var i = Math.max(0, Math.min(arr.length - 1, Math.round(x / fo * (arr.length - 1)))); return arr[i]; };
  /* 열(column) 밀도: n개 열, 각 열의 scrap/fabin/good 밀도(공유 max 정규화 0..1) */
  P.cols = function (inc, n) {
    var d = Wave.compute(inc, { n: 240 }), fo = inc.fabOut, out = [], mx = 0, c, i;
    for (c = 0; c < n; c++) {
      var x = (c + .5) / n * fo;
      var a = P.sample(d.inc, x, fo), s = P.sample(d.scrap, x, fo), g = P.sample(d.good, x, fo);
      out.push({ a: a, s: s, g: g }); mx = Math.max(mx, a + s, g);
    }
    mx = mx || 1;
    out.forEach(function (o) { o.a /= mx; o.s /= mx; o.g /= mx; });
    return { cols: out, post: d.post };
  };
  window.P910 = P;
})();
