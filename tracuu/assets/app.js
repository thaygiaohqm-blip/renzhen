/* Super Chaxun — tra cứu từ vựng, chữ Hán, ngữ pháp và câu ví dụ.
   Không có dữ liệu riêng: đọc thẳng các file data của Cihui (h1–h7, hx), Hanzi (k1–k7, meta) và Yufa (gram.js).
   Định tuyến bằng hash: #/ (tìm), #/tu/<id>, #/chu/<chữ>, #/np/<id>, #/lich-su. */
(function () {
  "use strict";
  const TC = window.TC;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const main = $("#main");
  const fmt = n => n.toLocaleString("vi-VN");
  const LVN = { 1: "HSK 1", 2: "HSK 2", 3: "HSK 3", 4: "HSK 4", 5: "HSK 5", 6: "HSK 6", 7: "HSK 7–9", 8: "Mở rộng" };
  const POSN = (window.MD_CATALOG && window.MD_CATALOG.posName) || {};
  const CJK = /[㐀-鿿]/;
  const RB = /([㐀-鿿])\[([^\]]+)\]/g;
  const plain = t => (t || "").replace(/\[[^\]]*\]/g, "");
  const ruby = t => esc(t).replace(RB, "<ruby>$1<rt>$2</rt></ruby>");
  const fold = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[đĐ]/g, "d").toLowerCase();
  const posVi = p => (p || "").split(",").map(x => POSN[x] || x).filter(Boolean).join(", ");
  const lvNum = l => l === "hx" ? 8 : +String(l).slice(1);
  const toastEl = $(".toast"); let toastT;
  const toast = t => { toastEl.textContent = t; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), 2200); };

  /* ------------------------------------------------------------ nạp dữ liệu */
  const WORDS = TC.words, CHARS = new Map(), PATS = [];
  const WBY = new Map();          // id → từ
  let RAD = {}, YFM = null, SENTS = null;
  TC.onWords = d => {
    d.topics.forEach(t => t.items.forEach(e => {
      const vi = e.vi || e.en || "";
      const w = {
        id: e.id, lv: lvNum(d.level), lvid: d.level, t: t.id, tn: t.vi || "", rb: e.w, w: plain(e.w), r: e.r || "", p: e.p || "", hv: e.hv || "", vi, en: e.en || "",
        alt: e.alt || [], c: e.c || "", cr: e.cr || "", cv: e.cv || "", e: e.e || "", ev: e.ev || "", old: e.old || ""
      };
      w.rmf = fold(w.r).replace(/[^a-z]/g, "");
      w.rtone = w.r.toLowerCase().replace(/[\s'’\-]/g, "");
      w.hvf = fold(w.hv);
      w.vsegs = fold(vi).split(/[;,()（）/]+/).map(s => s.trim()).filter(Boolean);
      w.esegs = String(w.en).toLowerCase().split(/[;,()/]+/).map(s => s.trim()).filter(Boolean);
      WORDS.push(w); WBY.set(w.id, w);
    }));
  };
  TC.onChars = (l, a) => a.forEach(r => {
    r.pyf = (r.py || []).map(x => fold(x).replace(/[^a-z]/g, ""));
    r.pytone = (r.py || []).map(x => x.toLowerCase());
    r.hvf = fold(r.hv); r.msegs = fold(r.m).split(/[;,()（）/]+/).map(s => s.trim()).filter(Boolean);
    r.esegs = (r.en || []).flatMap(x => String(x).toLowerCase().split(/[;,()/]+/)).map(s => s.trim()).filter(Boolean);
    CHARS.set(r.k, r);
  });
  TC.onMeta = m => { RAD = {}; (m.rad || []).forEach(r => { RAD[r.n] = r; }); };

  const FILES = ["h1", "h2", "h3", "h4", "h5", "h6", "h7", "hx"].map(f => "../cihui/data/" + f + ".js")
    .concat(["meta", "k1", "k2", "k3", "k4", "k5", "k6", "k7"].map(f => "../hanzi/data/" + f + ".js"), ["../yufa/data/gram.js"]);
  TC.total = FILES.length; TC.done = 0;
  let ready = false;
  const readyWaiters = [];
  function afterLoad() {
    if (window.YF) { YFM = window.YF.meta; PATS.push(...window.YF.pats); PATS.forEach(p => { p.plainp = plain(p.p); p.dn = (p.d || "").replace(/[“”"'‘’\d\s]/g, ""); p.vif = fold(p.vi); p.pyf = fold(py(p.pr || "")).replace(/[^a-z]/g, ""); }); }
    WORDS.sort((a, b) => a.lv - b.lv);
    ready = true;
    const qi = $("#tc-q"); if (qi) { ST.q = qi.value; sync(); }
    readyWaiters.splice(0);
    route();
  }
  FILES.forEach(src => {
    const s = document.createElement("script"); s.src = src; s.async = true;
    const fin = () => { TC.done++; paintStatus(); if (TC.done === TC.total) afterLoad(); };
    s.onload = fin; s.onerror = () => { console.error("Không tải được " + src); fin(); };
    document.head.appendChild(s);
  });
  const py = t => (t || "").replace(RB, "$2");

  /* ------------------------------------------------------------ đọc thành tiếng */
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-say]"); if (!b) return;
    e.preventDefault();
    if (!window.RZTTS || !RZTTS.ok) return toast("Trình duyệt này chưa hỗ trợ đọc thành tiếng.");
    RZTTS.speak(b.dataset.say || "", { rate: .9, btn: b });
  });
  const SPK = t => `<button class="ib" type="button" data-say="${esc(plain(t))}" aria-label="Nghe đọc" title="Nghe đọc"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg></button>`;

  /* ------------------------------------------------------------ lịch sử */
  const HK = "renzhen:tracuu:hist";
  const hist = () => { try { return JSON.parse(localStorage.getItem(HK) || "[]"); } catch (e) { return []; } };
  const saveHist = h => { try { localStorage.setItem(HK, JSON.stringify(h.slice(0, 60))); } catch (e) { /* bỏ qua */ } };
  function pushHist(t, id, label, sub) {
    const h = hist().filter(x => !(x.t === t && x.id === id));
    h.unshift({ t, id, label, sub: sub || "" }); saveHist(h);
  }
  const KIND = { tu: "Từ vựng", chu: "Chữ Hán", np: "Ngữ pháp" };

  /* ------------------------------------------------------------ tìm kiếm */
  const posKey = (a, b) => b.score - a.score || a.o.lv - b.o.lv || (a.o.w ? a.o.w.length - b.o.w.length : 0);
  const lastIndex = (a, q) => a.indexOf(q);
  function searchWords(q, lvF) {
    const out = [];
    const qs = q.trim(); if (!qs) return out;
    if (CJK.test(qs)) {
      const qq = qs.replace(/\s+/g, "");
      const inSent = qq.length >= 3;
      WORDS.forEach(o => {
        if (lvF && o.lv !== lvF) return;
        let s = 0, why = "chữ Hán";
        if (o.w === qq) s = 100;
        else if (o.alt.some(a => plain(a) === qq)) s = 92;
        else if (o.w.startsWith(qq)) s = 80 - Math.min(o.w.length - qq.length, 10);
        else if (o.w.includes(qq)) s = 60 - Math.min(o.w.length - qq.length, 10);
        else if (inSent && qq.includes(o.w)) { s = 30 + o.w.length * 4; why = "có trong câu"; }
        if (s) out.push({ o, score: s, why });
      });
      return out.sort(posKey);
    }
    const qf = fold(qs).replace(/\s+/g, " ").trim(), qp = qf.replace(/[^a-z]/g, ""), qpu = qp.replace(/v/g, "u");
    const tone = qs.toLowerCase().replace(/[\s'’\-]/g, "");
    const reW = qf.length >= 2 ? new RegExp("(^|[^a-z0-9])" + qf.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^a-z0-9]|$)") : null;
    const reE = qs.length >= 3 ? new RegExp("(^|[^a-z])" + qs.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^a-z]|$)") : null;
    WORDS.forEach(o => {
      if (lvF && o.lv !== lvF) return;
      let best = 0, why = "";
      const up = (s, w) => { if (s > best) { best = s; why = w; } };
      if (qp.length >= 1) {
        const hit = o.rmf === qp || o.rmf === qpu;
        if (hit) up(90 + (o.rtone === tone ? 8 : 0), "pinyin");
        else if (qp.length >= 2 && (o.rmf.startsWith(qp) || o.rmf.startsWith(qpu))) up(66 - Math.min(o.rmf.length - qp.length, 12), "pinyin");
        else if (qp.length >= 4 && (o.rmf.includes(qp) || o.rmf.includes(qpu))) up(42, "pinyin");
      }
      if (o.hvf) {
        if (o.hvf === qf) up(88, "Hán Việt");
        else if (o.hvf.startsWith(qf + " ") || o.hvf.startsWith(qf) && qf.length >= 3) up(66, "Hán Việt");
        else if (o.hvf.split(" ").includes(qf)) up(48, "Hán Việt");
      }
      if (o.vsegs.length) {
        if (o.vsegs.includes(qf)) up(84, "nghĩa Việt");
        else if (o.vsegs.some(s => s.startsWith(qf) && qf.length >= 2)) up(64, "nghĩa Việt");
        else if (reW && o.vsegs.some(s => reW.test(s))) up(54, "nghĩa Việt");
        else if (qf.length >= 3 && o.vsegs.some(s => s.includes(qf))) up(36, "nghĩa Việt");
      }
      if (o.esegs.length && qs.length >= 2) {
        const ql = qs.toLowerCase();
        if (o.esegs.includes(ql) || o.esegs.includes("to " + ql)) up(78, "tiếng Anh");
        else if (reE && o.esegs.some(s => reE.test(s))) up(46, "tiếng Anh");
      }
      if (best) out.push({ o, score: best + (o.vi.toLowerCase().includes(qs.toLowerCase()) ? 3 : 0), why });
    });
    return out.sort(posKey);
  }
  function searchChars(q) {
    const out = [], qs = q.trim(); if (!qs) return out;
    if (CJK.test(qs)) {
      const seen = new Set(); let i = 0;
      [...qs].forEach(c => { if (CJK.test(c) && !seen.has(c)) { seen.add(c); const o = CHARS.get(c); if (o) out.push({ o, score: 100 - i++, why: "chữ Hán" }); } });
      return out;
    }
    const qf = fold(qs).trim(), qp = qf.replace(/[^a-z]/g, ""), qpu = qp.replace(/v/g, "u");
    const tone = qs.toLowerCase().replace(/[\s'’\-]/g, "");
    const reW = qf.length >= 2 ? new RegExp("(^|[^a-z0-9])" + qf.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^a-z0-9]|$)") : null;
    CHARS.forEach(o => {
      let best = 0, why = "";
      const up = (s, w) => { if (s > best) { best = s; why = w; } };
      if (qp) {
        if (o.pyf.includes(qp) || o.pyf.includes(qpu)) up(86 + (o.pytone.includes(tone) ? 8 : 0), "pinyin");
        else if (qp.length >= 2 && o.pyf.some(x => x.startsWith(qp) || x.startsWith(qpu))) up(52, "pinyin");
      }
      if (o.hvf === qf) up(92, "Hán Việt");
      else if (qf.length >= 3 && o.hvf.startsWith(qf)) up(56, "Hán Việt");
      if (o.msegs.includes(qf)) up(80, "nghĩa Việt");
      else if (reW && o.msegs.some(s => reW.test(s))) up(50, "nghĩa Việt");
      if (qs.length >= 3) { const ql = qs.toLowerCase(); if (o.esegs.includes(ql) || o.esegs.includes("to " + ql)) up(70, "tiếng Anh"); }
      if (best) out.push({ o, score: best, why });
    });
    return out.sort((a, b) => b.score - a.score || a.o.l - b.o.l || a.o.s - b.o.s);
  }
  const gName = g => ((YFM && YFM.groups.find(x => x.id === g)) || { vi: g }).vi;
  const cName = c => (YFM && YFM.cv[c]) || c;
  const SLOT = /^(主语|宾语|谓语|定语|状语|补语|动词|名词|形容词|副词|数词|量词|代词|数量|处所|时间|地点|动作|结果|趋向|状态|动量|时量|施事|受事|其他成分|非生物体|[A-Z]{1,3}\d*|[\d\s]*|主语\d|宾语\d|动词\d|名词\d|形容词\d)(补语)?$/;
  /* khớp một điểm ngữ pháp dạng công thức/khung với một câu: các thành phần cố định phải xuất hiện đúng thứ tự, vị trí trống (主语, 宾语…) được bỏ qua */
  function sentMatch(pp, q) {
    const seq = /[+＋…]/.test(pp);
    const clean = pp.replace(/（[^）]*）|\([^)]*\)/g, "");
    if (!seq) {
      const els = clean.split(/[、，,\/／]+/).filter(f => f.length >= 2 && !SLOT.test(f));
      const hit = els.filter(f => q.includes(f)); return hit.length ? 50 + Math.min(Math.max(...hit.map(f => f.length)), 6) : 0;
    }
    const toks = clean.split(/[+＋………—、，,]+/).map(x => x.trim()).filter(Boolean);
    let pos = 0, lit = 0, slots = 0;
    for (const tk of toks) {
      const alts = tk.split(/[\/／]/).map(x => x.trim()).filter(Boolean);
      const L = alts.filter(a => !SLOT.test(a));
      if (!L.length) { slots++; continue; }
      let best = -1, len = 0;
      for (const a of L) { const i = q.indexOf(a, pos); if (i >= 0 && (best < 0 || i < best)) { best = i; len = a.length; } }
      if (best < 0) return 0;
      pos = best + len; lit += len;
    }
    if (!lit || toks.length < 2) return 0;
    if (lit < 2 && !slots) return 0;
    return 58 + Math.min(lit, 8);
  }
  function frags(p) { return p.split(/[……—…／/、，,（）()\s]+|\.{2,}/).filter(Boolean); }
  function searchPats(q, lvF) {
    const out = [], qs = q.trim(); if (!qs) return out;
    if (CJK.test(qs)) {
      const qq = qs.replace(/\s+/g, "");
      PATS.forEach(p => {
        if (lvF && p.lv !== lvF) return;
        const pp = p.plainp.replace(/\s+/g, "");
        let s = 0, why = "chữ Hán";
        if (pp === qq) s = 100;
        else if (frags(pp).some(f => f === qq)) s = 88;
        else if (qq.length >= 2 && pp.includes(qq)) s = 66 - Math.min(pp.length - qq.length, 20) / 2;
        else if (p.dn && qq.length >= 2 && p.dn.includes(qq)) { s = 72; why = "tên điểm ngữ pháp"; }
        else if (qq.length >= 3) { const m = sentMatch(pp, qq); if (m) { s = m; why = "có trong câu"; } }
        if (s) out.push({ o: p, score: s, why });
      });
    } else {
      const qf = fold(qs).replace(/\s+/g, " ").trim(), qp = qf.replace(/[^a-z]/g, "");
      if (qf.length < 2) return out;
      PATS.forEach(p => {
        if (lvF && p.lv !== lvF) return;
        let s = 0, why = "";
        const names = fold(gName(p.g) + " " + cName(p.c) + " " + (p.d || ""));
        if (names.includes(qf)) { s = 56; why = "nhóm ngữ pháp"; }
        if (p.vif.includes(qf)) { const v = qf.length >= 4 ? 44 : 30; if (v > s) { s = v; why = "giải thích"; } }
        if (qp.length >= 3 && p.pyf.includes(qp)) { if (50 > s) { s = 50; why = "pinyin"; } }
        if (s) out.push({ o: p, score: s, why });
      });
    }
    return out.sort((a, b) => b.score - a.score || a.o.lv - b.o.lv || a.o.n - b.o.n);
  }
  function sentences() {
    if (SENTS) return SENTS;
    const seen = new Set(), out = [];
    WORDS.forEach(o => { if (o.e) { const z = plain(o.e); if (!seen.has(z)) { seen.add(z); out.push({ z, rb: o.e, vi: o.ev, lv: o.lv, from: { t: "tu", id: o.id, label: o.w } }); } } });
    PATS.forEach(p => p.ex.forEach(x => { const z = x.plain || plain(x.zh); if (!seen.has(z)) { seen.add(z); out.push({ z, rb: x.zh, vi: x.vi, lv: p.lv, from: { t: "np", id: p.id, label: p.plainp } }); } }));
    SENTS = out; return out;
  }
  function searchSents(q, lvF) {
    const out = [], qs = q.trim(); if (!qs) return out;
    const S = sentences();
    if (CJK.test(qs)) {
      const qq = qs.replace(/\s+/g, "");
      if (qq.length < 2) return out;
      S.forEach(s => { if (lvF && s.lv !== lvF) return; const i = s.z.indexOf(qq); if (i >= 0) out.push({ o: s, score: 50 - Math.min(s.z.length, 40) / 2 - i / 4, why: "chữ Hán" }); });
    } else {
      const qf = fold(qs).trim(); if (qf.length < 4) return out;
      const re = new RegExp("(^|[^a-z0-9])" + qf.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^a-z0-9]|$)");
      S.forEach(s => { if (lvF && s.lv !== lvF) return; if (re.test(fold(s.vi))) out.push({ o: s, score: 30 - Math.min(s.z.length, 40) / 4, why: "nghĩa Việt" }); });
    }
    return out.sort((a, b) => b.score - a.score || a.o.lv - b.o.lv);
  }

  /* ------------------------------------------------------------ giao diện chung */
  const hero = (t, sub, pills) => `<section class="kh"><div class="kh__in"><div><h1>${t}</h1>${sub ? `<p>${sub}</p>` : ""}</div><div class="kh__stat">${pills || ""}</div></div></section>`;
  const pill = (t, b) => `<span class="pill">${t}${b != null ? " <b>" + b + "</b>" : ""}</span>`;
  function setNav(k) { $$("[data-nav]").forEach(a => a.classList.toggle("is-on", a.dataset.nav === k)); }
  function paintStatus() {
    const el = $("#tc-status"); if (!el) return;
    el.innerHTML = ready ? "" : `<p class="tc-load">Đang tải kho dữ liệu… ${TC.done}/${TC.total}</p>`;
  }
  const clip = (t, n) => { t = String(t || ""); return t.length > n ? t.slice(0, n).trim() + "…" : t; };
  const lvTag = n => `<span class="tag tag--lv">${LVN[n]}</span>`;

  const wordRow = (r, why) => { const o = r.o || r; return `<article class="tc-row"><a class="tc-main" href="#/tu/${esc(o.id)}">
      <span class="tc-hz" lang="zh">${ruby(o.rb)}</span>
      <span class="tc-mid"><span class="tc-l1"><b class="tc-py">${esc(o.r)}</b>${o.p ? `<span class="tc-pos">${esc(posVi(o.p))}</span>` : ""}${o.hv ? `<span class="tc-hv">${esc(o.hv)}</span>` : ""}</span>
        <span class="tc-vi">${esc(clip(o.vi, 140))}</span>${o.en && o.en !== o.vi ? `<span class="tc-en">${esc(clip(o.en, 110))}</span>` : ""}</span>
      <span class="tc-side">${lvTag(o.lv)}${why ? `<small class="tc-why">${esc(why)}</small>` : ""}</span></a>${SPK(o.w)}</article>`; };
  const charTile = (r, why) => { const o = r.o || r; return `<a class="tc-ch" href="#/chu/${encodeURIComponent(o.k)}"><span class="tc-chg" lang="zh">${esc(o.k)}</span>
      <span class="tc-chi"><b>${esc((o.py || []).join(" / "))}</b> <i>${esc(o.hv)}</i><span>${esc(clip(o.m, 80))}</span></span><span class="tc-side">${lvTag(o.l)}${why ? `<small class="tc-why">${esc(why)}</small>` : ""}</span></a>`; };
  const patRow = (r, why) => { const o = r.o || r; return `<a class="tc-row tc-pat" href="#/np/${esc(o.id)}"><span class="tc-hz tc-hz--p" lang="zh">${ruby(o.pr || o.p)}</span>
      <span class="tc-mid"><span class="tc-l1"><span class="tc-pos">${esc(gName(o.g))}</span><span class="tc-hv">${esc(cName(o.c))}${o.d ? " · " + esc(clip(o.d, 20)) : ""}</span></span><span class="tc-vi">${esc(clip(o.vi, 150))}</span></span>
      <span class="tc-side">${lvTag(o.lv)}${why ? `<small class="tc-why">${esc(why)}</small>` : ""}</span></a>`; };
  const sentRow = r => { const o = r.o || r; return `<article class="tc-row tc-sent"><div class="tc-main tc-main--s"><span class="tc-sz" lang="zh">${ruby(o.rb)}</span><span class="tc-vi">${esc(o.vi)}</span>
      <a class="tc-from" href="#/${o.from.t}/${encodeURIComponent(o.from.id)}">Từ ${esc(KIND[o.from.t].toLowerCase())} “${esc(o.from.label)}” · ${LVN[o.lv]}</a></div>${SPK(o.z)}</article>`; };

  /* ------------------------------------------------------------ trang tìm kiếm */
  const SAMPLES = [["学习", "chữ Hán"], ["xuéxí", "pinyin"], ["xue", "pinyin không dấu"], ["học tập", "nghĩa tiếng Việt"], ["HỌC", "âm Hán Việt"], ["library", "tiếng Anh"], ["把字句", "ngữ pháp"], ["so sánh", "nhóm ngữ pháp"], ["我把书放在桌子上", "dán cả câu để tìm từ và ngữ pháp"]];
  const TABS = [["tat", "Tất cả"], ["tu", "Từ vựng"], ["chu", "Chữ Hán"], ["np", "Ngữ pháp"], ["cau", "Câu ví dụ"]];
  const PAGE = 40;
  let ST = { q: "", tab: "tat", lv: 0, more: {} };
  function vSearch(q0, tab0, lv0) {
    setNav("tra"); document.title = "Super Chaxun — Tra cứu tiếng Trung";
    ST.q = q0 || ""; ST.tab = tab0 || "tat"; ST.lv = +lv0 || 0; ST.more = {};
    main.innerHTML = hero("Tra cứu tiếng Trung", "Một ô tìm cho cả từ vựng, chữ Hán, ngữ pháp và câu ví dụ. Gõ chữ Hán, pinyin (có hoặc không dấu), âm Hán Việt, nghĩa tiếng Việt hoặc tiếng Anh. Dán cả một câu tiếng Trung để biết câu có những từ và điểm ngữ pháp nào.",
      pill("Từ vựng", ready ? fmt(WORDS.length) : "…") + pill("Chữ Hán", ready ? fmt(CHARS.size) : "…") + pill("Ngữ pháp", ready ? fmt(PATS.length) : "…")) +
      `<div class="wrap"><div class="sbox"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      <input class="search search--big" type="search" id="tc-q" placeholder="Ví dụ: 学习, xuéxí, học tập, bàn, library…" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="${esc(ST.q)}" aria-label="Từ khóa tra cứu"></div>
      <div id="tc-status" aria-live="polite"></div><div class="chips tc-bar" id="tc-bar"></div><div id="tc-res"></div></div>`;
    paintStatus();
    const inp = $("#tc-q"); let tm;
    inp.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { ST.q = inp.value; ST.more = {}; sync(); draw(); }, 140); };
    inp.onkeydown = e => { if (e.key === "Enter") { clearTimeout(tm); ST.q = inp.value; ST.more = {}; sync(); draw(); inp.blur(); } };
    draw(); if (!ST.q) inp.focus({ preventScroll: true });
  }
  function sync() {
    const p = new URLSearchParams(); if (ST.q.trim()) p.set("q", ST.q.trim()); if (ST.tab !== "tat") p.set("t", ST.tab); if (ST.lv) p.set("lv", ST.lv);
    history.replaceState(null, "", "#/" + (p.toString() ? "?" + p : ""));
  }
  function startPage() {
    const h = hist().slice(0, 12);
    const rec = h.length ? `<h3 class="tc-h">Đã tra gần đây <a href="#/lich-su">Xem tất cả</a></h3><div class="tc-chips">${h.map(x => `<a class="tc-chip" href="#/${x.t}/${encodeURIComponent(x.id)}"><span lang="zh">${esc(x.label)}</span><small>${esc(KIND[x.t])}</small></a>`).join("")}</div>` : "";
    return `${rec}<h3 class="tc-h">Thử tra</h3><div class="tc-chips">${SAMPLES.map(s => `<button type="button" class="tc-chip" data-s="${esc(s[0])}"><span lang="zh">${esc(s[0])}</span><small>${esc(s[1])}</small></button>`).join("")}</div>
      <div class="tc-how"><div><b>Từ vựng</b><span>12.315 từ của HSK 1–9 và phần mở rộng: pinyin, âm Hán Việt, nghĩa Việt – Anh, ví dụ nghe đọc.</span></div>
      <div><b>Chữ Hán</b><span>3.088 chữ: cấu tạo, bộ thủ, nguồn gốc, số nét, các từ chứa chữ đó.</span></div>
      <div><b>Ngữ pháp</b><span>Hơn 800 điểm theo cấp độ, có giải thích tiếng Việt và ví dụ.</span></div>
      <div><b>Câu ví dụ</b><span>Tìm mọi câu ví dụ có chứa từ hoặc cụm bạn cần.</span></div></div>`;
  }
  let RES = null;
  function draw() {
    const box = $("#tc-res"), bar = $("#tc-bar"); if (!box) return;
    const q = ST.q.trim();
    if (!q) { bar.innerHTML = ""; box.innerHTML = startPage(); bindSamples(); return; }
    if (!ready) { bar.innerHTML = ""; box.innerHTML = '<p class="empty">Đang tải dữ liệu, kết quả sẽ hiện ngay khi xong…</p>'; readyWaiters.push(() => { if (ST.q.trim() === q) draw(); }); return; }
    const lv = ST.lv;
    const R = { tu: searchWords(q, lv), chu: searchChars(q), np: searchPats(q, lv), cau: searchSents(q, lv) };
    if (lv) R.chu = R.chu.filter(r => r.o.l === lv);
    RES = R;
    const cnt = k => R[k].length;
    const tot = cnt("tu") + cnt("chu") + cnt("np") + cnt("cau");
    bar.innerHTML = TABS.map(([k, n]) => `<button type="button" class="chip" data-tab="${k}" aria-current="${ST.tab === k}">${n}${k === "tat" ? ` <b>${fmt(tot)}</b>` : ` <b>${fmt(cnt(k))}</b>`}</button>`).join("") +
      `<label class="tc-lv">Cấp <select id="tc-lv" aria-label="Lọc theo cấp"><option value="0">Mọi cấp</option>${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<option value="${n}"${lv === n ? " selected" : ""}>${LVN[n]}</option>`).join("")}</select></label>`;
    $$("[data-tab]", bar).forEach(b => b.onclick = () => { ST.tab = b.dataset.tab; sync(); draw(); });
    $("#tc-lv").onchange = e => { ST.lv = +e.target.value; ST.more = {}; sync(); draw(); };
    if (!tot) { box.innerHTML = `<div class="empty"><h3>Không tìm thấy “${esc(q)}”</h3><p>Thử gõ pinyin không dấu (xuexi), âm Hán Việt (học), nghĩa tiếng Việt hoặc tiếng Anh. Kho này chỉ gồm từ, chữ và ngữ pháp của đại cương HSK 3.0.</p></div>`; return; }
    const sec = (k, title, items, render, per) => {
      if (!items.length) return "";
      const more = ST.more[k] || 1, n = ST.tab === "tat" ? per : PAGE * more, show = items.slice(0, n);
      return `<section class="tc-sec"><h3 class="tc-h">${title} <small>${fmt(items.length)}</small>${ST.tab === "tat" && items.length > per ? `<button type="button" class="tc-all" data-tab="${k}">Xem tất cả ${fmt(items.length)} →</button>` : ""}</h3>
        <div class="${k === "chu" ? "tc-chars" : "tc-list"}">${show.map(r => render(r, r.why)).join("")}</div>${ST.tab !== "tat" && items.length > n ? `<button type="button" class="btn btn--ghost tc-more" data-more="${k}">Hiện thêm (${fmt(items.length - n)} còn lại)</button>` : ""}</section>`;
    };
    const t = ST.tab;
    box.innerHTML = (t === "tat" || t === "chu" ? sec("chu", "Chữ Hán", R.chu, charTile, 6) : "") + (t === "tat" || t === "tu" ? sec("tu", "Từ vựng", R.tu, wordRow, 8) : "") +
      (t === "tat" || t === "np" ? sec("np", "Ngữ pháp", R.np, patRow, 5) : "") + (t === "tat" || t === "cau" ? sec("cau", "Câu ví dụ", R.cau, sentRow, 4) : "");
    $$("[data-tab]", box).forEach(b => b.onclick = () => { ST.tab = b.dataset.tab; sync(); draw(); window.scrollTo(0, 0); });
    $$("[data-more]", box).forEach(b => b.onclick = () => { ST.more[b.dataset.more] = (ST.more[b.dataset.more] || 1) + 1; draw(); });
  }
  function bindSamples() { $$("[data-s]").forEach(b => b.onclick = () => { const i = $("#tc-q"); i.value = b.dataset.s; ST.q = b.dataset.s; sync(); draw(); }); }

  /* ------------------------------------------------------------ chi tiết từ vựng */
  const kv = (k, v) => v ? `<div class="tc-kv"><dt>${k}</dt><dd>${v}</dd></div>` : "";
  const back = () => `<a class="crumb" href="#/" data-back>← Quay lại</a>`;
  document.addEventListener("click", e => { const a = e.target.closest("[data-back]"); if (a && history.length > 1 && (document.referrer || "").indexOf(location.host) >= 0 && /#\/(\?|$)|#\/(tu|chu|np)\//.test(document.referrer || "")) { e.preventDefault(); history.back(); } });
  function charStrip(w) {
    const cs = [...new Set([...w].filter(c => CJK.test(c)))];
    return cs.map(c => { const o = CHARS.get(c); return o ? `<a class="tc-part" href="#/chu/${encodeURIComponent(c)}"><span class="g" lang="zh">${esc(c)}</span><span><b>${esc((o.py || []).join(" / "))} · ${esc(o.hv)}</b><small>${esc(clip(o.m, 50))}</small></span></a>` : `<span class="tc-part tc-part--no"><span class="g" lang="zh">${esc(c)}</span><span><small>Ngoài 3.088 chữ HSK</small></span></span>`; }).join("");
  }
  function vWord(id) {
    setNav("tra");
    const o = WBY.get(id); if (!o) return nf();
    document.title = "Super Chaxun — " + o.w; pushHist("tu", id, o.w, o.r);
    const cs = [...new Set([...o.w].filter(c => CJK.test(c)))];
    const rel = [], seen = new Set([o.id]);
    cs.slice(0, 3).forEach(c => { WORDS.forEach(x => { if (x.w.includes(c) && !seen.has(x.id) && rel.length < 40) { seen.add(x.id); rel.push(x); } }); });
    const pats = PATS.filter(p => p.plainp.length <= 14 && frags(p.plainp).some(f => f.length >= 1 && o.w.length >= 1 && (f === o.w || (o.w.length >= 2 && f.includes(o.w)))) ).slice(0, 6);
    const ex = sentences().filter(s => s.z.includes(o.w) && s.z !== plain(o.e)).slice(0, 5);
    const cihui = `../cihui/#/${o.lvid}/${o.t}`;
    main.innerHTML = `<div class="wrap tc-detail">${back()}
      <section class="tc-head"><div class="tc-big" lang="zh">${ruby(o.rb)}</div><div class="tc-hi">
        <div class="tc-py2">${esc(o.r)} ${SPK(o.w)}</div>
        <div class="tags">${lvTag(o.lv)}${o.p ? `<span class="tag">${esc(posVi(o.p))}</span>` : ""}${o.tn ? `<span class="tag">${esc(o.tn)}</span>` : ""}${o.old ? `<span class="tag">Cấp cũ (2021): ${esc(o.old)}</span>` : ""}</div></div></section>
      <dl class="tc-dl">${kv("Âm Hán Việt", o.hv ? `<b class="tc-hvb">${esc(o.hv)}</b>` : "")}${kv("Nghĩa tiếng Việt", esc(o.vi))}${kv("Tiếng Anh", esc(o.en && o.en !== o.vi ? o.en : ""))}${kv("Dạng viết khác", o.alt.length ? `<span lang="zh">${o.alt.map(a => ruby(a)).join("、")}</span>` : "")}${kv("Lượng từ đi kèm", o.c ? `<span lang="zh">${ruby(o.cr ? o.c + "[" + o.cr + "]" : o.c)}</span>${o.cv ? " · " + esc(o.cv) : ""}` : "")}</dl>
      ${o.e ? `<h3 class="tc-h">Ví dụ</h3><div class="tc-ex"><div class="tc-exz" lang="zh">${ruby(o.e)}</div><div class="tc-exv">${esc(o.ev)}</div>${SPK(o.e)}</div>` : ""}
      ${cs.length ? `<h3 class="tc-h">Các chữ trong từ <small>bấm để xem cấu tạo và nguồn gốc</small></h3><div class="tc-parts">${charStrip(o.w)}</div>` : ""}
      ${ex.length ? `<h3 class="tc-h">Câu ví dụ khác</h3><div class="tc-list">${ex.map(s => sentRow({ o: s })).join("")}</div>` : ""}
      ${pats.length ? `<h3 class="tc-h">Ngữ pháp liên quan</h3><div class="tc-list">${pats.map(p => patRow({ o: p })).join("")}</div>` : ""}
      ${rel.length ? `<h3 class="tc-h">Từ cùng chữ <small>${rel.length}${rel.length >= 40 ? "+" : ""} từ</small></h3><div class="tc-chips">${rel.map(x => `<a class="tc-chip" href="#/tu/${esc(x.id)}"><span lang="zh">${esc(x.w)}</span><small>${esc(clip(x.vi.split(/[;,(（]/)[0], 22))}</small></a>`).join("")}</div>` : ""}
      <div class="tc-links"><a class="btn btn--primary" href="${cihui}">Học từ này trong Super Cihui</a><a class="btn btn--ghost" href="#/?q=${encodeURIComponent(o.w)}">Tra “${esc(o.w)}” ở mọi nơi</a></div></div>`;
    window.scrollTo(0, 0);
  }

  /* ------------------------------------------------------------ chi tiết chữ Hán */
  const LSN = { TH: "Tượng hình · 象形", CS: "Chỉ sự · 指事", HY: "Hội ý · 会意", HT: "Hình thanh · 形声", CC: "Chuyển chú · 转注", GT: "Giả tá · 假借" };
  function vChar(k) {
    setNav("tra"); const o = CHARS.get(k); if (!o) return nf();
    document.title = "Super Chaxun — " + k; pushHist("chu", k, k, (o.py || []).join(" / ") + " · " + o.hv);
    const rad = RAD[o.r];
    const parts = (o.p || []).map(p => { const c = CHARS.get(p[0]); return `<${c ? `a href="#/chu/${encodeURIComponent(p[0])}"` : "span"} class="tc-part${c ? "" : " tc-part--no"}"><span class="g" lang="zh">${esc(p[0])}</span><span><b>${esc(p[1] || "")}</b><small>${esc(clip((p[2] || "") + (p[3] ? " · dạng biến của " + p[3] : ""), 60))}</small></span></${c ? "a" : "span"}>`; }).join("");
    const ey = o.ey && typeof o.ey === "object" ? o.ey : null;
    const words = WORDS.filter(w => w.w.includes(k)).slice(0, 60);
    const heads = new Set([...(o.f || [])]);
    const fam = [];
    if (heads.size) CHARS.forEach(c => { if (c !== o && fam.length < 40 && ((c.f || []).some(h => heads.has(h)) || (c.p || []).some(p => heads.has(p[0])))) fam.push(c); });
    main.innerHTML = `<div class="wrap tc-detail">${back()}
      <section class="tc-head"><div class="tc-big tc-big--c" lang="zh">${esc(k)}</div><div class="tc-hi">
        <div class="tc-py2">${esc((o.py || []).join(" / "))} ${SPK(k)}</div>
        <div class="tc-hvl">${esc(o.hv)}</div><div class="tc-mean">${esc(o.m)}</div>
        <div class="tags">${lvTag(o.l)}<span class="tag">${o.s} nét</span>${rad ? `<span class="tag">Bộ ${esc(rad.g)} ${esc(rad.hv)}</span>` : ""}${o.ls && LSN[o.ls] ? `<span class="tag">${LSN[o.ls]}</span>` : ""}${o.tr && o.tr !== k ? `<span class="tag" lang="zh">Phồn thể: ${esc(o.tr)}</span>` : ""}</div></div></section>
      <dl class="tc-dl">${kv("Tiếng Anh", esc((o.en || []).join("; ")))}${kv("Cấu tạo", ey && ey.n ? "" : esc((o.o || "").replace(/¶/g, " ")))}</dl>
      ${parts ? `<h3 class="tc-h">Phân tích bộ thủ và thành phần</h3><div class="tc-parts">${parts}</div>` : ""}
      ${ey && ey.n ? `<h3 class="tc-h">Nguồn gốc</h3><div class="tc-note">${ey.n.split("¶").map(p => `<p>${ruby(p)}</p>`).join("")}</div>` : ""}
      ${words.length ? `<h3 class="tc-h">Từ vựng chứa chữ này <small>${words.length}${words.length >= 60 ? "+" : ""} từ</small></h3><div class="tc-list">${words.slice(0, 12).map(w => wordRow({ o: w })).join("")}</div>${words.length > 12 ? `<div class="tc-chips tc-chips--more">${words.slice(12).map(x => `<a class="tc-chip" href="#/tu/${esc(x.id)}"><span lang="zh">${esc(x.w)}</span><small>${esc(clip(x.vi.split(/[;,(（]/)[0], 22))}</small></a>`).join("")}</div>` : ""}` : ""}
      ${fam.length ? `<h3 class="tc-h">Cùng gia đình chữ <small>chung phần ${[...heads].map(esc).join(", ")}</small></h3><div class="tc-chars">${fam.map(c => charTile({ o: c })).join("")}</div>` : ""}
      <div class="tc-links"><a class="btn btn--primary" href="../hanzi/#/tim-kiem?q=${encodeURIComponent(k)}">Xem thứ tự nét trong Super Hanzi</a><a class="btn btn--ghost" href="#/?q=${encodeURIComponent(k)}">Tra “${esc(k)}” ở mọi nơi</a></div></div>`;
    window.scrollTo(0, 0);
  }

  /* ------------------------------------------------------------ chi tiết ngữ pháp */
  function vPat(id) {
    setNav("tra"); const o = PATS.find(p => p.id === id); if (!o) return nf();
    document.title = "Super Chaxun — " + o.plainp; pushHist("np", id, clip(o.plainp, 18), LVN[o.lv]);
    const ws = [...new Set(o.plainp.replace(/（[^）]*）|\([^)]*\)/g, "").split(/[+＋………—、，,\/／\s]+/).map(x => x.trim()).filter(x => x && x.length <= 6 && !SLOT.test(x)))].slice(0, 10);
    main.innerHTML = `<div class="wrap tc-detail">${back()}
      <section class="tc-head"><div class="tc-big tc-big--p" lang="zh">${ruby(o.pr || o.p)}</div><div class="tc-hi"><div class="tags">${lvTag(o.lv)}<span class="tag">${esc(gName(o.g))}</span><span class="tag">${esc(cName(o.c))}</span>${o.d ? `<span class="tag">${esc(o.d)}</span>` : ""}${o.old ? `<span class="tag">Cấp cũ (2021): ${esc(o.old)}</span>` : ""}</div></div></section>
      ${o.vi ? `<h3 class="tc-h">Giải thích</h3><div class="tc-note"><p lang="vi">${ruby(o.viR || o.vi)}</p></div>` : ""}
      ${o.forms.length ? `<h3 class="tc-h">Các dạng thường gặp</h3><div class="tc-chips">${o.forms.map(f => `<span class="tc-chip" lang="zh">${ruby(f)}</span>`).join("")}</div>` : ""}
      ${o.ex.length ? `<h3 class="tc-h">Ví dụ</h3>${o.ex.map(x => `<div class="tc-ex"><div class="tc-exz" lang="zh">${ruby(x.zh)}</div><div class="tc-exv">${esc(x.vi)}</div>${SPK(x.plain || x.zh)}</div>`).join("")}` : `<p class="tc-miss">Điểm này chưa có câu ví dụ riêng.</p>`}
      ${ws.length ? `<h3 class="tc-h">Tra các thành phần</h3><div class="tc-chips">${ws.map(f => `<a class="tc-chip" href="#/?q=${encodeURIComponent(f)}"><span lang="zh">${esc(f)}</span><small>tra</small></a>`).join("")}</div>` : ""}
      <div class="tc-links"><a class="btn btn--primary" href="../yufa/#/mau/${esc(o.id)}">Học điểm này trong Super Yufa</a></div></div>`;
    window.scrollTo(0, 0);
  }

  /* ------------------------------------------------------------ lịch sử */
  function vHist() {
    setNav("ls"); document.title = "Super Chaxun — Đã tra gần đây";
    const h = hist();
    main.innerHTML = hero("Đã tra gần đây", "Các từ, chữ Hán và điểm ngữ pháp bạn đã mở, lưu trên thiết bị này.", pill("Mục", h.length)) +
      `<div class="wrap">${h.length ? `<div class="chips"><button class="btn btn--ghost btn--sm" type="button" id="tc-clear">Xóa lịch sử</button></div><div class="tc-chips tc-chips--big">${h.map(x => `<a class="tc-chip" href="#/${x.t}/${encodeURIComponent(x.id)}"><span lang="zh">${esc(x.label)}</span><small>${esc(KIND[x.t])}${x.sub ? " · " + esc(clip(x.sub, 28)) : ""}</small></a>`).join("")}</div>` : `<p class="empty">Chưa có mục nào. Hãy tra một từ rồi mở chi tiết, nó sẽ hiện ở đây.</p>`}</div>`;
    const c = $("#tc-clear"); if (c) c.onclick = () => { saveHist([]); vHist(); };
  }
  function nf() { setNav(""); main.innerHTML = `<div class="wrap"><div class="empty"><h3>Không có mục này</h3><p>Mục có thể đã đổi mã sau khi cập nhật dữ liệu. Hãy tra lại bằng ô tìm kiếm.</p><a class="btn btn--primary" href="#/">Về trang tra cứu</a></div></div>`; }

  /* ------------------------------------------------------------ định tuyến */
  function route() {
    const raw = location.hash.replace(/^#\/?/, ""), [pp, qs] = raw.split("?");
    const seg = pp.split("/").filter(Boolean).map(decodeURIComponent), q = new URLSearchParams(qs || "");
    const needs = seg[0] && ["tu", "chu", "np"].includes(seg[0]);
    if (needs && !ready) { setNav("tra"); main.innerHTML = '<div class="wrap"><p class="empty">Đang tải dữ liệu… <span id="tc-status"></span></p></div>'; return; }
    if (seg[0] === "tu" && seg[1]) return vWord(seg[1]);
    if (seg[0] === "chu" && seg[1]) return vChar(seg[1]);
    if (seg[0] === "np" && seg[1]) return vPat(seg[1]);
    if (seg[0] === "lich-su") return vHist();
    vSearch(q.get("q") || "", q.get("t") || "tat", q.get("lv") || 0);
  }
  window.addEventListener("hashchange", route);
  document.addEventListener("keydown", e => { if (e.key === "/" && !e.target.closest("input,textarea,select")) { const i = $("#tc-q"); if (i) { e.preventDefault(); i.focus(); i.select(); } } });
  route();
})();
