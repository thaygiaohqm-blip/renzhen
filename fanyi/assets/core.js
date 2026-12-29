/* Super Fanyi: kho dữ liệu, nạp từng bài khi cần */
window.FY = {
  parts: [], words: 0, lines: 0, d: {}, w: {},
  index: function (o) { this.parts = o.parts; this.words = o.words; this.lines = o.lines; },
  add: function (k, o) { this.d[k] = o; },
  load: function (k) {
    var me = this;
    if (me.d[k]) return Promise.resolve(me.d[k]);
    if (me.w[k]) return me.w[k];
    return me.w[k] = new Promise(function (ok, no) {
      var s = document.createElement("script"), f = typeof k === "number" ? "b" + (k < 10 ? "0" : "") + k : k;
      s.src = "data/" + f + ".js";
      s.onload = function () { me.d[k] ? ok(me.d[k]) : no(new Error(f)); };
      s.onerror = function () { delete me.w[k]; s.remove(); no(new Error(f)); };
      document.head.appendChild(s);
    });
  }
};
