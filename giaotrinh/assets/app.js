/* Super Jiaocheng — bài khóa của giáo trình. Dữ liệu: data/b*.js (GT.add). */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var main = $("#main"), B = GT.books;
  var RB = /([㐀-鿿])\[([^\]]+)\]/g;
  var plain = function (t) { return (t || "").replace(RB, "$1"); };
  var ruby = function (t) { return esc(t).replace(RB, "<ruby>$1<rt>$2</rt></ruby>"); };
  var store = function (k, v) { try { if (v === undefined) return localStorage.getItem("renzhen:gt:" + k); localStorage.setItem("renzhen:gt:" + k, v); } catch (e) { /* bỏ qua */ } return null; };
  var SHOW_PY = store("py") !== "0", SHOW_VI = store("vi") !== "0";
  var SPK = '<button class="ib" type="button" data-say aria-label="Nghe đọc" title="Nghe đọc"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg></button>';
  var hero = function (t, sub) { return '<section class="kh"><div class="kh__in"><div><h1>' + t + "</h1>" + (sub ? "<p>" + sub + "</p>" : "") + "</div></div></section>"; };
  var setNav = function (k) { $$("[data-nav]").forEach(function (a) { a.classList.toggle("is-on", a.dataset.nav === k); }); };
  var toTop = function () { var d = document.documentElement, o = d.style.scrollBehavior; d.style.scrollBehavior = "auto"; window.scrollTo(0, 0); d.style.scrollBehavior = o; };
  var say = function (t, b) { if (window.RZTTS && RZTTS.ok) RZTTS.speak(t, { rate: .9, btn: b }); };
  var PEND = [["b2", "HSK 2", "新HSK教程 2", "Giáo trình Chuẩn HSK 3.0 · Quyển 2"], ["b3", "HSK 3", "新HSK教程 3", "Giáo trình Chuẩn HSK 3.0 · Quyển 3"], ["b4a", "HSK 4", "新HSK教程 4上", "Giáo trình Chuẩn HSK 3.0 · Quyển 4A"], ["b4b", "HSK 4", "新HSK教程 4下", "Giáo trình Chuẩn HSK 3.0 · Quyển 4B"]];
  var nLines = function (L) { return L.texts.reduce(function (s, t) { return s + t.lines.length; }, 0); };

  function home() {
    var tot = B.reduce(function (s, b) { return s + b.lessons.length; }, 0);
    main.innerHTML = hero("Giáo trình", "Bài khóa của bộ 《新HSK教程》 theo từng cuốn và từng bài: pinyin trên chữ, dịch tiếng Việt, nghe đọc từng câu.") +
      '<div class="wrap"><div class="gt-books">' + B.map(function (b) {
        return '<a class="gt-book" href="#/sach/' + b.id + '"><span class="gt-book__lv">' + esc(b.lv) + '</span><span class="gt-book__zh" lang="zh">' + esc(b.zh) + "</span><h3>" + esc(b.title) + "</h3><p>" + b.lessons.length + " bài" + (b.note ? " · " + esc(b.note) : "") + "</p></a>";
      }).join("") + PEND.filter(function (q) { return !B.some(function (b) { return b.id === q[0]; }); }).map(function (q) {
        return '<div class="gt-book" style="opacity:.62"><span class="gt-book__lv">' + q[1] + '</span><span class="gt-book__zh" lang="zh">' + q[2] + "</span><h3>" + q[3] + "</h3><p>Đang cập nhật</p></div>";
      }).join("") + "</div>" + (tot ? "" : '<div class="gt-miss">Chưa có dữ liệu.</div>') + "</div>";
  }
  function book(id) {
    var b = B.filter(function (x) { return x.id === id; })[0]; if (!b) return home();
    main.innerHTML = hero(esc(b.title), esc(b.lv) + " · " + b.lessons.length + " bài") + '<div class="wrap"><div class="gt-tools"><a class="btn btn--ghost" href="#/">← Các cuốn</a></div><div class="gt-lessons">' +
      b.lessons.map(function (L) { return '<a class="gt-lesson" href="#/sach/' + b.id + "/" + L.n + '"><span class="gt-no">' + L.n + '</span><span><b lang="zh">' + esc(plain(L.zh)) + "</b><small>" + esc(L.vi) + " · " + nLines(L) + " câu</small></span></a>"; }).join("") + "</div></div>";
  }
  function lineHTML(l, para) {
    return '<div class="gt-line">' + (para || !l.sp ? "" : '<span class="gt-sp" lang="zh">' + esc(l.sp) + "</span>") + '<div style="flex:1"><div class="jp' + (SHOW_PY ? "" : " yf-hide") + '" lang="zh">' + ruby(l.zh) + '</div><div class="gt-vi">' + esc(l.vi || "") + "</div></div>" + SPK.replace("data-say", 'data-say="' + esc(plain(l.zh).replace(/[^㐀-鿿，。！？、]/g, "")) + '"') + "</div>";
  }
  function lesson(id, n) {
    var b = B.filter(function (x) { return x.id === id; })[0]; if (!b) return home();
    var i = b.lessons.findIndex(function (x) { return x.n === +n; }); if (i < 0) return book(id);
    var L = b.lessons[i], prev = b.lessons[i - 1], next = b.lessons[i + 1];
    main.innerHTML = hero('<span lang="zh">' + ruby(L.zh) + "</span>", esc(b.title) + " · Bài " + L.n + " · " + esc(L.vi)) +
      '<div class="wrap' + (SHOW_VI ? "" : " gt-hide-vi") + '" id="les"><div class="gt-tools"><a class="btn btn--ghost" href="#/sach/' + b.id + '">← Mục lục</a><button class="btn btn--ghost" data-py>' + (SHOW_PY ? "Ẩn pinyin" : "Hiện pinyin") + '</button><button class="btn btn--ghost" data-vi>' + (SHOW_VI ? "Ẩn nghĩa" : "Hiện nghĩa") + '</button><button class="btn btn--primary" data-all>▶ Nghe cả bài</button></div>' +
      L.texts.map(function (t) {
        return '<section class="gt-text' + (t.para ? " gt-para" : "") + '"><h2>' + esc(t.h) + "</h2>" + (t.ctx ? '<p class="gt-ctx">' + esc(t.ctx) + "</p>" : "") + t.lines.map(function (l) { return lineHTML(l, t.para); }).join("") + "</section>";
      }).join("") +
      (L.texts.length ? "" : '<div class="gt-miss">Bài này chưa có dữ liệu.</div>') +
      '<div class="gt-tools" style="margin-top:20px">' + (prev ? '<a class="btn btn--ghost" href="#/sach/' + b.id + "/" + prev.n + '">← Bài ' + prev.n + "</a>" : "") + (next ? '<a class="btn btn--ghost" href="#/sach/' + b.id + "/" + next.n + '">Bài ' + next.n + " →</a>" : "") + "</div></div>";
    $("[data-py]").onclick = function () { SHOW_PY = !SHOW_PY; store("py", SHOW_PY ? "1" : "0"); lesson(id, n); };
    $("[data-vi]").onclick = function () { SHOW_VI = !SHOW_VI; store("vi", SHOW_VI ? "1" : "0"); lesson(id, n); };
    $("[data-all]").onclick = function (e) { var t = L.texts.map(function (x) { return x.lines.map(function (l) { return plain(l.zh).replace(/[^㐀-鿿，。！？、]/g, ""); }).join(""); }).join(""); say(t, e.currentTarget); };
  }
  function search(q) {
    main.innerHTML = hero("Tìm câu", "Gõ chữ Hán hoặc từ khóa tiếng Việt để tìm câu trong bài khóa.") + '<div class="wrap"><input class="inp" id="q" type="search" placeholder="Ví dụ: 手机, điện thoại…" value="' + esc(q) + '" style="width:100%;padding:12px 16px;font-size:17px;border:1px solid var(--line);border-radius:var(--r)"><div id="res"></div></div>';
    var run = function () {
      var v = $("#q").value.trim().toLowerCase(), out = []; if (!v) { $("#res").innerHTML = ""; return; }
      B.forEach(function (b) { b.lessons.forEach(function (L) { L.texts.forEach(function (t) { t.lines.forEach(function (l) { if (out.length < 80 && (plain(l.zh).indexOf(v) >= 0 || (l.vi || "").toLowerCase().indexOf(v) >= 0)) out.push([b, L, l]); }); }); }); });
      $("#res").innerHTML = out.length ? out.map(function (r) { return '<a class="gt-line" style="text-decoration:none;color:inherit" href="#/sach/' + r[0].id + "/" + r[1].n + '"><div style="flex:1"><div class="jp" lang="zh">' + ruby(r[2].zh) + '</div><div class="gt-vi">' + esc(r[2].vi || "") + '</div><div class="gt-prog">' + esc(r[0].title) + " · Bài " + r[1].n + "</div></div></a>"; }).join("") : '<p class="note">Không tìm thấy.</p>';
    };
    $("#q").oninput = run; run();
  }
  document.addEventListener("click", function (e) { var s = e.target.closest("[data-say]"); if (s && s.dataset.say) say(s.dataset.say, s); });
  function route() {
    window.RZTTS && RZTTS.stop();
    var seg = location.hash.replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean).map(decodeURIComponent), qs = new URLSearchParams(location.hash.split("?")[1] || "");
    document.title = "Super Jiaocheng — Giáo trình HSK 3.0"; toTop();
    if (seg[0] === "tim-kiem") { setNav("tim-kiem"); return search(qs.get("q") || ""); }
    setNav("sach");
    if (seg[0] === "sach" && seg[2]) return lesson(seg[1], seg[2]);
    if (seg[0] === "sach" && seg[1]) return book(seg[1]);
    home();
  }
  window.addEventListener("hashchange", route); route();
})();
