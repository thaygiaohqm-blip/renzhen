/* Super Fanyi — sách "Nhịp cầu Việt – Trung" theo từng bài. Dữ liệu: data/*.js, dựng bằng tools/build.py. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var main = $("#main"), root = document.documentElement;
  var esc = function (t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var RB = /([㐀-鿿])\[([^\]]+)\]/g, RUN = /(?:[㐀-鿿]\[[^\]]+\])+/g;
  /* dữ liệu đã thoát ký tự HTML từ lúc dựng, chỉ còn <b> <i> <br> */
  var ruby = function (t) { return (t || "").replace(RUN, function (m) { return '<span lang="zh" class="z">' + m.replace(RB, "<ruby>$1<rt>$2</rt></ruby>") + "</span>"; }); };
  var plain = function (t) { return (t || "").replace(RB, "$1").replace(/<br>/g, " ").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"); };
  var store = function (k, v) { try { if (v === undefined) return localStorage.getItem("renzhen:fy:" + k); localStorage.setItem("renzhen:fy:" + k, v); } catch (e) { /* bỏ qua */ } return null; };
  var PY = store("py") !== "0", CV = store("che") === "1", DONE = {};
  try { DONE = JSON.parse(store("done") || "{}") || {}; } catch (e) { /* bỏ qua */ }
  var ALL = []; FY.parts.forEach(function (p) { p.l.forEach(function (x) { ALL[x[0]] = { n: x[0], zh: x[1], vi: x[2], knot: x[3], part: p }; }); });
  var IC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';
  var spk = function (t) { return '<button class="ib fy-say" type="button" data-say="' + esc(plain(t)) + '" aria-label="Nghe đọc câu này" title="Nghe đọc">' + IC + "</button>"; };
  var hero = function (t, sub, k) { return '<section class="kh"><div class="kh__in"><div>' + (k ? '<p class="fy-kick">' + k + "</p>" : "") + "<h1>" + t + "</h1>" + (sub ? "<p>" + sub + "</p>" : "") + "</div></div></section>"; };
  var cover = function (html) { return '<div class="fy-cv"><button class="fy-peek" type="button" data-peek>Bấm để xem bản dịch</button><div class="fy-cv__in">' + html + "</div></div>"; };
  var setNav = function (k) { $$("[data-nav]").forEach(function (a) { if (a.dataset.nav === k) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); };
  var toTop = function () { window.scrollTo({ top: 0, behavior: "instant" }); };
  var toast = function (m) { var t = $(".toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("show"); }, 1800); };

  /* ---------- hiện / ẩn pinyin và bản dịch, giữ nguyên chỗ đang đọc ---------- */
  function paint() {
    root.classList.toggle("fy-nopy", !PY); root.classList.toggle("fy-che", CV);
    $$("[data-t]").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.t === "py" ? PY : !CV); });
  }
  function flip(k) {
    var bar = $(".fy-bar"), y = bar ? bar.getBoundingClientRect().bottom + 4 : 80;
    var a = $$("[data-a]", main).filter(function (e) { return e.getBoundingClientRect().bottom > y; })[0], was = a && a.getBoundingClientRect().top;
    if (k === "py") { PY = !PY; store("py", PY ? "1" : "0"); $$(".is-py").forEach(function (e) { e.classList.remove("is-py"); }); }
    else { CV = !CV; store("che", CV ? "1" : "0"); $$(".is-open").forEach(function (e) { e.classList.remove("is-open"); }); }
    paint();
    if (a && window.scrollY > 0) window.scrollBy({ top: a.getBoundingClientRect().top - was, behavior: "instant" });
    toast(k === "py" ? (PY ? "Đã hiện pinyin" : "Đã ẩn pinyin. Bấm vào câu để xem riêng câu đó") : (CV ? "Đã che bản dịch. Bấm vào ô để xem" : "Đã hiện bản dịch"));
  }
  var sw = function (k, t) { return '<button class="fy-sw" type="button" role="switch" data-t="' + k + '" aria-checked="true"><i></i><span>' + t + "</span></button>"; };
  var bar = function (sec, noCv) {
    return '<div class="fy-bar"><div class="fy-bar__in"><div class="fy-bar__sw">' + sw("py", "Pinyin") + (noCv ? "" : sw("vi", "Bản dịch")) + "</div>" +
      (sec ? '<nav class="fy-bar__nav" aria-label="Các mục của bài">' + sec.map(function (s) { return '<button type="button" data-go="' + s[0] + '">' + s[1] + "</button>"; }).join("") + "</nav>" : "") + "</div></div>";
  };

  /* ---------- khối văn bản ---------- */
  function blocks(B, o) {
    o = o || {};
    return B.map(function (b) {
      if (b.t === "table") return '<div class="fy-tw" data-a><table class="fy-tb"><thead><tr>' + b.h.map(function (c) { return "<th>" + ruby(c) + "</th>"; }).join("") + "</tr></thead><tbody>" + b.r.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + ruby(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
      if (b.t === "ol" || b.t === "ul") return "<" + b.t + ' class="fy-li" data-a>' + b.x.map(function (x) { return "<li>" + ruby(x) + "</li>"; }).join("") + "</" + b.t + ">";
      if (b.t === "h2" || b.t === "h3") return "<" + b.t + ">" + ruby(b.x) + "</" + b.t + ">";
      var z = plain(b.x), han = (z.match(/[㐀-鿿]/g) || []).length;
      return '<p class="fy-p' + (o.say && han > 24 && han > z.length * .55 ? " fy-p--zh" : "") + '" data-a>' + ruby(b.x) + (o.say && han > 24 && han > z.length * .55 ? spk(b.x.replace(/<b>.*?<\/b>/, "")) : "") + "</p>";
    }).join("");
  }

  /* ---------- mục lục ---------- */
  function home() {
    var nd = Object.keys(DONE).length, last = +store("last") || 0;
    main.innerHTML = hero("Nhịp cầu Việt – Trung", "50 tình huống biên phiên dịch thực chiến. Bạn vào vai Phạm Tường Vi, phiên dịch viên 24 tuổi, đi từ cửa đón khách ở sân bay Nội Bài tới cabin phiên dịch hội nghị. Mỗi bài có một nút thắt.", '<span lang="zh">越中之桥</span> · ' + FY.words.toLocaleString("vi") + " từ vựng · " + FY.lines.toLocaleString("vi") + " lượt thoại") +
      '<div class="wrap fy-home"><div class="fy-acts"><a class="btn btn--primary" href="#/bai/' + (last || 1) + '">' + (last ? "Học tiếp bài " + last : "Bắt đầu với bài 1") + '</a><a class="btn btn--ghost" href="#/hanh-trang">Hành trang nghề dịch</a><a class="btn btn--ghost" href="#/mo-dau">Cách dùng sách</a>' + (nd ? '<span class="fy-count">Đã học ' + nd + "/50 bài</span>" : "") + "</div>" +
      FY.parts.map(function (p) {
        return '<section class="fy-part"><h2>' + esc(p.t) + ' <span lang="zh">' + esc(p.zh) + '</span></h2><div class="fy-grid">' + p.l.map(function (x) {
          var n = x[0], f = "img/b" + (n < 10 ? "0" : "") + n + ".webp";
          return '<a class="fy-card" href="#/bai/' + n + '"><img src="' + f + '" alt="" width="1200" height="675" loading="lazy" decoding="async"><span class="fy-card__b"><span class="fy-card__n">Bài ' + n + (DONE[n] ? ' <em>✓ đã học</em>' : "") + '</span><b lang="zh">' + esc(x[1]) + "</b><strong>" + esc(x[2]) + "</strong><small>" + esc(x[3]) + "</small></span></a>";
        }).join("") + "</div></section>";
      }).join("") + "</div>";
  }

  /* ---------- một bài ---------- */
  var SEC = [["tu-vung", "Từ vựng"], ["nhan-vat", "Nhân vật"], ["thuc-chien", "Thực chiến"], ["so-tay", "Sổ tay"], ["phan-xa", "Phản xạ"], ["bien-dich", "Biên dịch"]];
  var h2 = function (i, zh) { return '<h2 id="' + SEC[i][0] + '" tabindex="-1">' + (i + 1) + ". " + ["Từ vựng", "Nhân vật", "Thực chiến", "Sổ tay của Vi", "Phản xạ", "Biên dịch"][i] + ' <span lang="zh">' + zh + "</span></h2>"; };
  function line(o, i) {
    if (o.k === "c") return '<p class="fy-cue" data-a id="l' + i + '">' + ruby(o.x) + "</p>";
    var say = '<div class="fy-tx' + (o.z ? " is-zh" : "") + '"><div>' + ruby(o.x) + "</div>" + (o.z ? spk(o.x) : "") + "</div>";
    return '<div class="fy-line' + (o.v ? " is-vi" : "") + '" data-a id="l' + i + '"><div class="fy-who"><b>' + esc(o.w) + "</b>" + (o.r ? " <span>" + ruby(o.r) + "</span>" : "") + (o.a ? " <em>" + ruby(o.a) + "</em>" : "") + "</div>" + (o.d ? cover(say) : say) +
      (o.f ? cover('<div class="fy-tx fy-ref' + (o.fz ? " is-zh" : "") + '"><div>' + ruby(o.f) + "</div>" + (o.fz ? spk(o.f) : "") + "</div>") : "") + "</div>";
  }
  function lesson(n, at) {
    var M = ALL[n]; if (!M) return home();
    var tk = route.k;
    main.innerHTML = hero(esc(M.vi), "", "Bài " + n) + '<p class="empty">Đang mở bài ' + n + "…</p>";
    FY.load(n).then(function (L) {
      if (tk !== route.k) return;
      store("last", n);
      var f = "img/b" + (n < 10 ? "0" : "") + n + ".webp", foot = function () {
        return '<nav class="fy-pn" aria-label="Chuyển bài">' + (n > 1 ? '<a class="btn btn--ghost" href="#/bai/' + (n - 1) + '">← Bài ' + (n - 1) + "</a>" : "<span></span>") + '<a class="btn btn--ghost" href="#/">Mục lục</a>' + (n < 50 ? '<a class="btn btn--primary" href="#/bai/' + (n + 1) + '">Bài ' + (n + 1) + " →</a>" : "<span></span>") + "</nav>";
      };
      main.innerHTML = hero('<span class="fy-h1">' + ruby(L.zh) + "</span>", esc(L.vi), "Bài " + n + " · " + esc(M.part.t)) + bar(SEC) +
        '<article class="wrap fy-les"><div class="fy-open"><figure><img src="' + f + '" alt="' + esc(plain(L.cap)) + '" width="1200" height="675"><figcaption>' + ruby(L.cap) + "</figcaption></figure><div>" + L.intro.map(function (x) { return '<p class="fy-p" data-a>' + ruby(x) + "</p>"; }).join("") + '<p class="fy-goal" data-a><b>Học xong bài này, bạn làm được:</b> ' + ruby(L.goal) + "</p></div></div>" +
        "<section>" + h2(0, "词汇") + '<div class="fy-ws">' + L.words.map(function (w) { return '<div class="fy-w" data-a><div class="fy-w__t"><b lang="zh">' + esc(w[0]) + '</b><span class="fy-w__p">' + esc(w[1]) + "</span></div><div><strong>" + ruby(w[3]) + "</strong>" + (w[2] ? "<small>" + esc(w[2]) + "</small>" : "") + "</div>" + spk(esc(w[0])) + "</div>"; }).join("") + "</div></section>" +
        "<section>" + h2(1, "人物介绍") + '<div class="fy-cast">' + L.cast.map(function (c, i) { return '<div data-a><h3>' + (i ? 'Phía Việt Nam <span lang="zh">越方</span>' : 'Phía Trung Quốc <span lang="zh">中方</span>') + '</h3><p class="fy-org">' + ruby(c[0]) + "</p><ul>" + c.slice(1).map(function (x) { return "<li>" + ruby(x) + "</li>"; }).join("") + "</ul></div>"; }).join("") + "</div></section>" +
        "<section>" + h2(2, "实战演练") + '<p class="fy-tip">Muốn luyện dịch, hãy tắt “Bản dịch”: đọc lời nhân vật, tự dịch thành tiếng, rồi bấm vào ô che để so với lời của Vi. <button class="btn btn--ghost btn--sm" type="button" data-play>▶ Nghe lần lượt các câu tiếng Trung</button></p>' + L.stage.map(line).join("") + "</section>" +
        "<section>" + h2(3, "译员笔记") + '<div class="fy-notes">' + blocks(L.notes) + "</div></section>" +
        "<section>" + h2(4, "快速反应") + '<p class="fy-tip">Mục tiêu là bật ra trong ba giây.</p><div class="fy-dr">' + L.drill.map(function (d, i) { return '<div class="fy-d" data-a id="d' + i + '"><div class="fy-d__v">' + ruby(d[0]) + "</div>" + cover('<div class="fy-tx is-zh"><div>' + ruby(d[1]) + "</div>" + spk(d[1]) + "</div>") + "</div>"; }).join("") + "</div></section>" +
        "<section>" + h2(5, "笔译练习") + blocks(L.task, { say: 1 }) + '<details class="fy-key"><summary>Bài dịch tham khảo</summary><div>' + blocks(L.key, { say: 1 }) + "</div></details></section>" +
        '<div class="fy-done"><button class="btn" type="button" data-done></button></div>' + foot() + "</article>";
      paint(); doneBtn(n);
      var el = at && document.getElementById(at);
      if (el) { var cv = el.querySelectorAll(".fy-cv"); [].forEach.call(cv, function (c) { c.classList.add("is-open"); }); go(el, true); }
    }, function () { if (tk === route.k) main.innerHTML = hero("Bài " + n) + '<div class="wrap"><p class="empty">Chưa tải được bài này. Hãy kiểm tra mạng rồi <a href="#/bai/' + n + '" onclick="location.reload()">thử lại</a>.</p></div>'; });
  }
  function doneBtn(n) { var b = $("[data-done]"); b.className = "btn " + (DONE[n] ? "btn--ghost" : "btn--primary"); b.textContent = DONE[n] ? "✓ Đã học bài " + n + " (bấm để bỏ đánh dấu)" : "Đánh dấu đã học bài " + n; b.dataset.done = n; }
  function go(el, flash) {
    var b = $(".fy-bar"), smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches && !flash;
    var off = b ? parseFloat(getComputedStyle(b).top) * zoom() + b.getBoundingClientRect().height : 60;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - off - 14, behavior: smooth ? "smooth" : "instant" });
    if (flash) { el.classList.add("is-hit"); setTimeout(function () { el.classList.remove("is-hit"); }, 2600); }
  }
  var zoom = function () { return parseFloat(getComputedStyle(main).zoom) || 1; };

  /* ---------- trang chữ: lời mở đầu, hành trang ---------- */
  function page(k, title, sub) {
    var tk = route.k; main.innerHTML = hero(title, sub) + '<p class="empty">Đang tải…</p>';
    FY.load(k).then(function (o) { if (tk !== route.k) return; main.innerHTML = hero(title, sub) + bar(null, true) + '<article class="wrap fy-les fy-page">' + blocks(o.b) + '<nav class="fy-pn"><a class="btn btn--ghost" href="#/">Mục lục</a><a class="btn btn--primary" href="' + (k === "a0" ? '#/hanh-trang">Hành trang nghề dịch →' : '#/bai/1">Bài 1 →') + "</a></nav></article>"; paint(); },
      function () { if (tk === route.k) main.innerHTML = hero(title) + '<p class="empty">Chưa tải được trang này. Hãy kiểm tra mạng rồi tải lại.</p>'; });
  }

  /* ---------- tìm câu ---------- */
  var IDX = null;
  function buildIdx() {
    if (IDX) return Promise.resolve(IDX);
    var ns = []; for (var i = 1; i <= 50; i++) ns.push(FY.load(i));
    return Promise.all(ns).then(function (Ls) {
      IDX = [];
      Ls.forEach(function (L) {
        L.words.forEach(function (w) { IDX.push([L.n, "tu-vung", "Từ vựng", w[0] + ' <span class="fy-w__p">' + w[1] + "</span>", w[2] ? w[3] + " (" + w[2] + ")" : w[3]]); });
        L.stage.forEach(function (o, i) {
          if (o.k !== "l") return; var nx = L.stage[i + 1], tr = o.f || (nx && nx.d ? nx.x : ""); if (o.d && !o.f) { var pv = L.stage[i - 1]; tr = tr || (pv && pv.x) || ""; if (pv && pv.k === "l" && !pv.f) return; }
          IDX.push([L.n, "l" + i, o.w, o.x, tr]);
        });
        L.drill.forEach(function (d, i) { IDX.push([L.n, "d" + i, "Phản xạ", d[1], d[0]]); });
      });
      IDX.forEach(function (r) { r[5] = (plain(r[3]) + " " + plain(r[4])).toLowerCase(); });
      return IDX;
    });
  }
  function search(q) {
    main.innerHTML = hero("Tìm câu", "Gõ chữ Hán hoặc tiếng Việt để tìm trong từ vựng, hội thoại và câu phản xạ của cả 50 bài.") + bar(null, true) + '<div class="wrap fy-les"><input class="fy-q" id="q" type="search" aria-label="Từ cần tìm" placeholder="Ví dụ: 定金, báo giá, sầu riêng…" value="' + esc(q) + '"><div id="res" aria-live="polite"></div></div>';
    paint(); var tm, tk = route.k, inp = $("#q"), res = $("#res");
    var run = function () {
      var v = inp.value.trim().toLowerCase(); if (!v) { res.innerHTML = ""; return; }
      try { history.replaceState(null, "", "#/tim-kiem?q=" + encodeURIComponent(inp.value.trim())); } catch (e) { /* bỏ qua */ }
      if (!IDX) res.innerHTML = '<p class="empty">Đang tải 50 bài…</p>';
      buildIdx().then(function (X) {
        if (tk !== route.k || v !== inp.value.trim().toLowerCase()) return;
        var out = X.filter(function (r) { return r[5].indexOf(v) >= 0; });
        res.innerHTML = out.length ? '<p class="fy-tip">' + out.length + " kết quả" + (out.length > 100 ? ", hiện 100 kết quả đầu" : "") + "</p>" + out.slice(0, 100).map(function (r) { return '<a class="fy-hit" href="#/bai/' + r[0] + "/" + r[1] + '"><div>' + ruby(r[3]) + "</div>" + (r[4] ? '<div class="fy-hit__v">' + ruby(r[4]) + "</div>" : "") + "<small>Bài " + r[0] + " · " + esc(ALL[r[0]].vi) + " · " + esc(r[2]) + "</small></a>"; }).join("") : '<p class="empty">Không tìm thấy câu nào có “' + esc(inp.value.trim()) + "”.</p>";
      }, function () { res.innerHTML = '<p class="empty">Chưa tải được dữ liệu. Hãy kiểm tra mạng rồi thử lại.</p>'; });
    };
    inp.oninput = function () { clearTimeout(tm); tm = setTimeout(run, 220); }; inp.focus({ preventScroll: true }); run();
  }

  /* ---------- nghe ---------- */
  var chain = null;
  function stopChain() { if (chain) { chain.b.textContent = "▶ Nghe lần lượt các câu tiếng Trung"; $$(".is-now").forEach(function (e) { e.classList.remove("is-now"); }); chain = null; } }
  function playAll(b) {
    if (chain) { stopChain(); RZTTS.stop(); return; }
    if (!window.RZTTS || !RZTTS.ok) return toast("Trình duyệt này chưa hỗ trợ đọc thành tiếng");
    var me = chain = { b: b }, q = $$(".fy-line").map(function (l) { return [l, $("[data-say]", l)]; }).filter(function (x) { return x[1]; }), i = 0; b.textContent = "■ Dừng";
    (function next() {
      if (chain !== me) return; $$(".is-now").forEach(function (e) { e.classList.remove("is-now"); });
      if (i >= q.length) return stopChain();
      var x = q[i++]; x[0].classList.add("is-now"); var r = x[0].getBoundingClientRect(); if (r.top < 160 || r.bottom > innerHeight - 40) go(x[0]);
      RZTTS.speak(x[1].dataset.say, { rate: .9, noToggle: true, onend: function () { setTimeout(next, 350); } });
    })();
  }

  document.addEventListener("click", function (e) {
    var t = e.target, b;
    if ((b = t.closest("[data-say]"))) { e.preventDefault(); stopChain(); if (window.RZTTS && RZTTS.ok) RZTTS.speak(b.dataset.say, { rate: .9, btn: b }); else toast("Trình duyệt này chưa hỗ trợ đọc thành tiếng"); return; }
    if ((b = t.closest("[data-t]"))) return flip(b.dataset.t);
    if ((b = t.closest("[data-go]"))) return go(document.getElementById(b.dataset.go));
    if ((b = t.closest("[data-peek]"))) { b.parentNode.classList.add("is-open"); return; }
    if ((b = t.closest("[data-play]"))) return playAll(b);
    if ((b = t.closest("[data-done]"))) { var n = +b.dataset.done; if (DONE[n]) delete DONE[n]; else DONE[n] = 1; store("done", JSON.stringify(DONE)); return doneBtn(n); }
    if (!PY && !t.closest("a,button,summary,input") && (b = t.closest(".fy-tx,.fy-w,.fy-p,.fy-cue,td,li,.fy-h1")) && !String(getSelection())) b.classList.toggle("is-py");
  });
  /* đánh dấu mục đang đọc trên thanh công cụ */
  var tick = false;
  addEventListener("scroll", function () {
    if (tick) return; tick = true;
    requestAnimationFrame(function () {
      tick = false; var bs = $$("[data-go]"); if (!bs.length) return;
      var y = $(".fy-bar").getBoundingClientRect().bottom + 40, cur = -1;
      bs.forEach(function (b, i) { var h = document.getElementById(b.dataset.go); if (h && h.getBoundingClientRect().top < y) cur = i; });
      bs.forEach(function (b, i) { var on = i === cur; if (on !== b.classList.contains("is-on")) { b.classList.toggle("is-on", on); if (on) { var nv = b.parentNode; nv.scrollTo({ left: b.offsetLeft - nv.offsetLeft - 40, behavior: "instant" }); } } });
    });
  }, { passive: true });

  function route() {
    route.k = (route.k || 0) + 1; stopChain(); window.RZTTS && RZTTS.stop();
    var h = location.hash.replace(/^#\/?/, "").split("?"), s = h[0].split("/").filter(Boolean), q = new URLSearchParams(h[1] || "").get("q") || "";
    toTop(); document.title = "Super Fanyi — Luyện biên phiên dịch Trung – Việt";
    if (s[0] === "bai" && ALL[+s[1]]) { setNav("bai"); document.title = "Bài " + (+s[1]) + ". " + ALL[+s[1]].vi + " — Super Fanyi"; return lesson(+s[1], s[2]); }
    if (s[0] === "hanh-trang") { setNav("hanh-trang"); return page("a1", "Hành trang nghề dịch Việt – Trung", "Những gì riêng của cặp ngôn ngữ Việt – Trung mà bạn nên nắm trước khi vào bài 1."); }
    if (s[0] === "mo-dau") { setNav("mo-dau"); return page("a0", "Lời mở đầu", "Người đồng hành của bạn và cách dùng sách."); }
    if (s[0] === "tim-kiem") { setNav("tim-kiem"); return search(q); }
    setNav("bai"); home(); paint();
  }
  addEventListener("hashchange", route); paint(); route();
})();
