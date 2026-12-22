/* Tree feelings deck prototype: reads the cards from #deck-data and draws four ways in. */
(function () {
  "use strict";
  var ICONS = {"Spring": {"corner": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" role=\"img\" aria-label=\"Spring: Service-tree leaf\"><path d=\"M12 23V4\" stroke=\"#4F7F2E\" stroke-width=\"1.3\" stroke-linecap=\"round\"></path><ellipse cx=\"8.3\" cy=\"7\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(-24 8.3 7)\" fill=\"#4F7F2E\"></ellipse><ellipse cx=\"15.7\" cy=\"7\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(24 15.7 7)\" fill=\"#4F7F2E\"></ellipse><ellipse cx=\"8.3\" cy=\"10.6\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(-24 8.3 10.6)\" fill=\"#4F7F2E\"></ellipse><ellipse cx=\"15.7\" cy=\"10.6\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(24 15.7 10.6)\" fill=\"#4F7F2E\"></ellipse><ellipse cx=\"8.3\" cy=\"14.2\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(-24 8.3 14.2)\" fill=\"#4F7F2E\"></ellipse><ellipse cx=\"15.7\" cy=\"14.2\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(24 15.7 14.2)\" fill=\"#4F7F2E\"></ellipse><ellipse cx=\"8.3\" cy=\"17.8\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(-24 8.3 17.8)\" fill=\"#4F7F2E\"></ellipse><ellipse cx=\"15.7\" cy=\"17.8\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(24 15.7 17.8)\" fill=\"#4F7F2E\"></ellipse><ellipse cx=\"12\" cy=\"3.6\" rx=\"1.5\" ry=\"2.9\" fill=\"#4F7F2E\"></ellipse></svg>", "ph": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" role=\"img\" aria-label=\"Spring: Service-tree leaf\"><path d=\"M12 23V4\" stroke=\"#1F3315\" stroke-width=\"1.3\" stroke-linecap=\"round\"></path><ellipse cx=\"8.3\" cy=\"7\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(-24 8.3 7)\" fill=\"#1F3315\"></ellipse><ellipse cx=\"15.7\" cy=\"7\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(24 15.7 7)\" fill=\"#1F3315\"></ellipse><ellipse cx=\"8.3\" cy=\"10.6\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(-24 8.3 10.6)\" fill=\"#1F3315\"></ellipse><ellipse cx=\"15.7\" cy=\"10.6\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(24 15.7 10.6)\" fill=\"#1F3315\"></ellipse><ellipse cx=\"8.3\" cy=\"14.2\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(-24 8.3 14.2)\" fill=\"#1F3315\"></ellipse><ellipse cx=\"15.7\" cy=\"14.2\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(24 15.7 14.2)\" fill=\"#1F3315\"></ellipse><ellipse cx=\"8.3\" cy=\"17.8\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(-24 8.3 17.8)\" fill=\"#1F3315\"></ellipse><ellipse cx=\"15.7\" cy=\"17.8\" rx=\"3.3\" ry=\"1.45\" transform=\"rotate(24 15.7 17.8)\" fill=\"#1F3315\"></ellipse><ellipse cx=\"12\" cy=\"3.6\" rx=\"1.5\" ry=\"2.9\" fill=\"#1F3315\"></ellipse></svg>"}, "Summer": {"corner": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" role=\"img\" aria-label=\"Summer: Small-leaved Lime leaf\"><path d=\"M12 17.2V23.4\" stroke=\"#C99212\" stroke-width=\"1.6\" stroke-linecap=\"round\"></path><path d=\"M12 2C13 5 19.5 7 20 12.5 20.4 17 16.5 19.6 13.6 18.6 12.8 18.4 12.2 17.6 12 17.2 11.6 18 10.6 19 9 19 5.6 19.2 3.4 16 4 12.2 4.8 7.4 11 5.2 12 2Z\" fill=\"#C99212\"></path><path d=\"M12 4.5V17M12 9L8.5 7.5M12 9L15.5 7.5M12 12.5L6.5 11M12 12.5L17.5 11M12 16L7 15.5M12 16L17 15.5\" stroke=\"#FBF8F1\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"></path></svg>", "ph": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" role=\"img\" aria-label=\"Summer: Small-leaved Lime leaf\"><path d=\"M12 17.2V23.4\" stroke=\"#2B230A\" stroke-width=\"1.6\" stroke-linecap=\"round\"></path><path d=\"M12 2C13 5 19.5 7 20 12.5 20.4 17 16.5 19.6 13.6 18.6 12.8 18.4 12.2 17.6 12 17.2 11.6 18 10.6 19 9 19 5.6 19.2 3.4 16 4 12.2 4.8 7.4 11 5.2 12 2Z\" fill=\"#2B230A\"></path><path d=\"M12 4.5V17M12 9L8.5 7.5M12 9L15.5 7.5M12 12.5L6.5 11M12 12.5L17.5 11M12 16L7 15.5M12 16L17 15.5\" stroke=\"#f8ecc4\" stroke-width=\"0.9\" fill=\"none\" stroke-linecap=\"round\"></path></svg>"}, "Autumn": {"corner": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" role=\"img\" aria-label=\"Autumn: Copper Beech leaf\"><path d=\"M12 19.6V23.4\" stroke=\"#B24A22\" stroke-width=\"1.6\" stroke-linecap=\"round\"></path><path d=\"M12 2C16.5 4.5 18.6 9 18 13.5 17.4 17.4 14.6 19.6 12 20 9.4 19.6 6.6 17.4 6 13.5 5.4 9 7.5 4.5 12 2Z\" fill=\"#B24A22\"></path><path d=\"M12 4.5V19.5\" stroke=\"#FBF8F1\" stroke-width=\"0.9\" stroke-linecap=\"round\"></path><path d=\"M12 7L7.2 4.6M12 7L16.8 4.6\" stroke=\"#FBF8F1\" stroke-width=\"0.85\" stroke-linecap=\"round\"></path><path d=\"M12 9.6L7.4 7.199999999999999M12 9.6L16.8 7.199999999999999\" stroke=\"#FBF8F1\" stroke-width=\"0.85\" stroke-linecap=\"round\"></path><path d=\"M12 12.2L7.2 9.799999999999999M12 12.2L16.8 9.799999999999999\" stroke=\"#FBF8F1\" stroke-width=\"0.85\" stroke-linecap=\"round\"></path><path d=\"M12 14.8L7.4 12.4M12 14.8L16.8 12.4\" stroke=\"#FBF8F1\" stroke-width=\"0.85\" stroke-linecap=\"round\"></path><path d=\"M12 17.2L7.2 14.799999999999999M12 17.2L16.8 14.799999999999999\" stroke=\"#FBF8F1\" stroke-width=\"0.85\" stroke-linecap=\"round\"></path></svg>", "ph": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" role=\"img\" aria-label=\"Autumn: Copper Beech leaf\"><path d=\"M12 19.6V23.4\" stroke=\"#FFFFFF\" stroke-width=\"1.6\" stroke-linecap=\"round\"></path><path d=\"M12 2C16.5 4.5 18.6 9 18 13.5 17.4 17.4 14.6 19.6 12 20 9.4 19.6 6.6 17.4 6 13.5 5.4 9 7.5 4.5 12 2Z\" fill=\"#FFFFFF\"></path><path d=\"M12 4.5V19.5\" stroke=\"#f1d9cb\" stroke-width=\"0.9\" stroke-linecap=\"round\"></path><path d=\"M12 7L7.2 4.6M12 7L16.8 4.6\" stroke=\"#f1d9cb\" stroke-width=\"0.85\" stroke-linecap=\"round\"></path><path d=\"M12 9.6L7.4 7.199999999999999M12 9.6L16.8 7.199999999999999\" stroke=\"#f1d9cb\" stroke-width=\"0.85\" stroke-linecap=\"round\"></path><path d=\"M12 12.2L7.2 9.799999999999999M12 12.2L16.8 9.799999999999999\" stroke=\"#f1d9cb\" stroke-width=\"0.85\" stroke-linecap=\"round\"></path><path d=\"M12 14.8L7.4 12.4M12 14.8L16.8 12.4\" stroke=\"#f1d9cb\" stroke-width=\"0.85\" stroke-linecap=\"round\"></path><path d=\"M12 17.2L7.2 14.799999999999999M12 17.2L16.8 14.799999999999999\" stroke=\"#f1d9cb\" stroke-width=\"0.85\" stroke-linecap=\"round\"></path></svg>"}, "Winter": {"corner": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" role=\"img\" aria-label=\"Winter: Yew leaf\"><path d=\"M12 23V2.5\" stroke=\"#2E4A68\" stroke-width=\"1.4\" stroke-linecap=\"round\"></path><path d=\"M12 4.5L8 2.8M12 4.5L16 2.8\" stroke=\"#2E4A68\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><path d=\"M12 6.8L8 5.1M12 6.8L16 5.1\" stroke=\"#2E4A68\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><path d=\"M12 9.1L8 7.3999999999999995M12 9.1L16 7.3999999999999995\" stroke=\"#2E4A68\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><path d=\"M12 11.4L8 9.700000000000001M12 11.4L16 9.700000000000001\" stroke=\"#2E4A68\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><path d=\"M12 13.7L8 12.0M12 13.7L16 12.0\" stroke=\"#2E4A68\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><path d=\"M12 16L8 14.3M12 16L16 14.3\" stroke=\"#2E4A68\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><path d=\"M12 18.3L8 16.6M12 18.3L16 16.6\" stroke=\"#2E4A68\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><path d=\"M12 20.6L8 18.900000000000002M12 20.6L16 18.900000000000002\" stroke=\"#2E4A68\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><circle cx=\"16.4\" cy=\"17.4\" r=\"2.5\" fill=\"#C0392B\"></circle><circle cx=\"16.4\" cy=\"17.4\" r=\"0.9\" fill=\"#3A2A1E\"></circle></svg>", "ph": "<svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" role=\"img\" aria-label=\"Winter: Yew leaf\"><path d=\"M12 23V2.5\" stroke=\"#FFFFFF\" stroke-width=\"1.4\" stroke-linecap=\"round\"></path><path d=\"M12 4.5L8 2.8M12 4.5L16 2.8\" stroke=\"#FFFFFF\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><path d=\"M12 6.8L8 5.1M12 6.8L16 5.1\" stroke=\"#FFFFFF\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><path d=\"M12 9.1L8 7.3999999999999995M12 9.1L16 7.3999999999999995\" stroke=\"#FFFFFF\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><path d=\"M12 11.4L8 9.700000000000001M12 11.4L16 9.700000000000001\" stroke=\"#FFFFFF\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><path d=\"M12 13.7L8 12.0M12 13.7L16 12.0\" stroke=\"#FFFFFF\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><path d=\"M12 16L8 14.3M12 16L16 14.3\" stroke=\"#FFFFFF\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><path d=\"M12 18.3L8 16.6M12 18.3L16 16.6\" stroke=\"#FFFFFF\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><path d=\"M12 20.6L8 18.900000000000002M12 20.6L16 18.900000000000002\" stroke=\"#FFFFFF\" stroke-width=\"1.7\" stroke-linecap=\"round\"></path><circle cx=\"16.4\" cy=\"17.4\" r=\"2.5\" fill=\"#C0392B\"></circle><circle cx=\"16.4\" cy=\"17.4\" r=\"0.9\" fill=\"#3A2A1E\"></circle></svg>"}};
  var data = JSON.parse(document.getElementById("deck-data").textContent);
  var cards = data.cards;
  var SEASONS = ["Spring", "Summer", "Autumn", "Winter"];
  var m = new Date().getMonth();
  var NOW = m >= 2 && m <= 4 ? "Spring" : m >= 5 && m <= 7 ? "Summer" : m >= 8 && m <= 10 ? "Autumn" : "Winter";
  var MONTH = new Date().getMonth() + 1;
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var bySlug = {}; cards.forEach(function (c) { bySlug[c.slug] = c; });
  function inSeason(c) { return (c.months || []).indexOf(MONTH) >= 0; }
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === "text") e.textContent = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  function seasonFirst(list) {
    var start = SEASONS.indexOf(NOW);
    return list.slice().sort(function (a, b) {
      return ((SEASONS.indexOf(a.suit) - start + 4) % 4) - ((SEASONS.indexOf(b.suit) - start + 4) % 4);
    });
  }
  function picture(c, part) {
    var box = el("div", { "class": part === "top" ? "tc-top" : "tc-bot" });
    var p = c.pics && c.pics[part];
    if (p) {
      box.appendChild(el("img", { src: "/tree-deck/img/" + p.src, alt: p.alt, loading: "lazy", decoding: "async" }));
    } else {
      box.appendChild(el("div", { "class": "tc-ph", html: ICONS[c.suit].ph }));
    }
    return box;
  }
  function index(c, corner) {
    var d = el("div", { "class": "tc-idx " + corner, "aria-hidden": corner === "br" ? "true" : "false" });
    d.appendChild(el("b", { text: c.val, "class": (c.val === "6" || c.val === "9") ? "u" : "" }));
    d.insertAdjacentHTML("beforeend", ICONS[c.suit].corner);
    return d;
  }
  function card(c) {
    var t = el("div", { "class": "tcard s-" + c.suit.toLowerCase() + (c.emotion.length > 13 ? " long" : "") });
    t.appendChild(picture(c, "top"));
    t.appendChild(el("div", { "class": "tc-band" }, [
      el("div", { "class": "tc-kick", text: c.suit + " · " + c.tree }),
      el("div", { "class": "tc-emo", text: c.emotion }),
      el("div", { "class": "tc-def", text: c.short }),
      el("div", { "class": "tc-line", text: c.sentence })
    ]));
    t.appendChild(picture(c, "bot"));
    if (c.pics) t.appendChild(el("div", { "class": "tc-credit", html: "<i>" + c.latin + "</i> · " + c.pics.short }));
    t.appendChild(index(c, "tl"));
    t.appendChild(index(c, "br"));
    return t;
  }
  function label(c) { return c.rank + " of " + c.suit + ": " + c.emotion + ", " + c.tree; }

  // detail view
  var dialog = document.getElementById("deck-dialog");
  var dList = [], dIdx = 0;
  var dPrev = dialog.querySelector(".deck-prev"), dNext = dialog.querySelector(".deck-next"), dPos = dialog.querySelector(".deck-dpos");
  function open(c, from, list) {
    dialog._from = from;
    dList = list && list.length ? list : [c];
    dIdx = Math.max(0, dList.indexOf(c));
    render(0);
    if (!dialog.open) { if (dialog.showModal) dialog.showModal(); else dialog.setAttribute("open", ""); }
  }
  function step(d) {
    var j = dIdx + d;
    if (j < 0 || j >= dList.length) return;
    dIdx = j; render(d);
  }
  function render(dir) {
    var c = dList[dIdx];
    var many = dList.length > 1;
    dPrev.hidden = dNext.hidden = dPos.hidden = !many;
    dPrev.disabled = dIdx === 0; dNext.disabled = dIdx === dList.length - 1;
    dPos.textContent = (dIdx + 1) + " of " + dList.length;
    var body = dialog.querySelector(".deck-detail");
    body.textContent = "";
    body.className = "deck-detail" + (dir && !reduce ? (dir > 0 ? " slide-l" : " slide-r") : "");
    dialog.scrollTop = 0;
    dialog.setAttribute("aria-label", c.emotion + ": " + c.tree);
    body.appendChild(card(c));
    var dl = el("dl");
    [["Card", c.rank + " of " + c.suit], ["Out of 10", c.score === "±" ? "Either way: high or low" : c.score === "—" ? "Hard to place" : c.score],
     ["Tree", c.tree], ["Latin", c.latin], ["Native status", c.status], ["In Crystal Palace Park", c.count + (c.count === 1 ? " tree" : " trees") + " on record"],
     ["When to look", c.moment + (inSeason(c) ? " (in season now)" : "")], ["Source", c.source]].concat(c.pics ? [["Pictures", c.pics.credits.join(". ") + (c.pics.note ? ". " + c.pics.note : "")]] : []).forEach(function (r) {
      dl.appendChild(el("dt", { text: r[0] })); dl.appendChild(el("dd", { text: r[1] }));
    });
    var send = el("button", { type: "button", "class": "deck-btn deck-send", text: "Send this card" });
    send.addEventListener("click", function () { share(c, send); });
    var near = el("div", { "class": "deck-near" }, [el("h3", { text: "Close to this feeling" })]);
    var nearRow = el("div", { "class": "deck-words" });
    (c.near || []).forEach(function (s) {
      var n = bySlug[s]; if (!n) return;
      var b = el("button", { type: "button", "class": "deck-word s-" + n.suit.toLowerCase() }, [el("b", { text: n.emotion }), el("span", { text: n.short })]);
      b.addEventListener("click", function () {
        var list = [c].concat(c.near.map(function (x) { return bySlug[x]; }).filter(Boolean));
        dList = list; dIdx = list.indexOf(n); render(1);
      });
      nearRow.appendChild(b);
    });
    near.appendChild(nearRow);
    body.appendChild(el("div", { "class": "deck-facts" }, [
      el("h2", { text: c.emotion }), el("p", { "class": "what", text: c.brief }), el("p", { text: c.sentence }), send, near, dl]));
    if (history.replaceState) history.replaceState(null, "", "#" + c.slug);
  }
  // 1. a link for every card, and a way to send it
  function link(c) { return location.origin + "/tree-deck/" + c.slug + "/"; } // that page has the preview picture
  function share(c, btn) {
    var url = link(c), title = c.emotion + " · " + c.tree;
    if (navigator.share) { navigator.share({ title: title, text: c.emotion + ": " + c.short, url: url }).catch(function () {}); return; }
    var done = function () { btn.textContent = "Link copied"; setTimeout(function () { btn.textContent = "Send this card"; }, 2200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { prompt("Copy this link:", url); });
    else prompt("Copy this link:", url);
  }
  function fromHash() {
    var c = bySlug[decodeURIComponent(location.hash.slice(1))];
    if (c) open(c, null, cards);
  }
  window.addEventListener("hashchange", fromHash);
  dPrev.addEventListener("click", function () { step(-1); });
  dNext.addEventListener("click", function () { step(1); });
  dialog.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { step(1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { step(-1); e.preventDefault(); }
  });
  // swipe left or right on the open card to move through the list it came from
  var tx = null, ty = 0;
  dialog.addEventListener("touchstart", function (e) { if (e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } }, { passive: true });
  dialog.addEventListener("touchend", function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  dialog.querySelector(".deck-close").addEventListener("click", function () { dialog.close(); });
  dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", function () {
    if (history.replaceState && location.hash) history.replaceState(null, "", location.pathname + location.search);
    if (dialog._from) dialog._from.focus();
  });

  // On phones each grid is a swipeable row of cards (CSS scroll-snap); the line under it says where you are.
  function grid(target, list) {
    target.textContent = "";
    target.scrollLeft = 0;
    list.forEach(function (c) {
      var b = el("button", { type: "button", "aria-label": label(c) + ". Open card." });
      b.appendChild(card(c));
      b.addEventListener("click", function () { open(c, b, list); });
      target.appendChild(b);
    });
    var pos = target.nextElementSibling;
    if (!pos || !pos.classList.contains("deck-pos")) {
      pos = el("p", { "class": "deck-pos", "aria-hidden": "true" });
      target.parentNode.insertBefore(pos, target.nextSibling);
      target.addEventListener("scroll", function () { where(target, pos); }, { passive: true });
    }
    where(target, pos);
  }
  function where(target, pos) {
    var n = target.children.length;
    if (n < 2) { pos.textContent = ""; return; }
    var w = target.children[0].getBoundingClientRect().width || 1;
    var i = Math.min(n - 1, Math.round(target.scrollLeft / (w + 14)));
    pos.textContent = (i + 1) + " of " + n + " · swipe for more";
  }

  // tabs
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".deck-tabs [role=tab]"));
  function show(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { show(t); });
    t.addEventListener("keydown", function (e) {
      var j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
      if (j === null) return;
      j = (j + tabs.length) % tabs.length; show(tabs[j]); tabs[j].focus(); e.preventDefault();
    });
  });

  // 1. how are you, out of 10
  var range = document.getElementById("deck-range"), out = document.getElementById("deck-out");
  var feelGrid = document.getElementById("deck-feel-grid"), feelCount = document.getElementById("deck-feel-count");
  var mode = "score";
  function feel() {
    var list;
    if (mode === "mixed") { list = cards.filter(function (c) { return c.val === "A"; }); feelCount.textContent = "The four Aces: feelings that can tip either way."; }
    else if (mode === "court") { list = cards.filter(function (c) { return "JQK".indexOf(c.val) >= 0; }); feelCount.textContent = "Jacks, Queens and Kings: the feelings that are hard to name."; }
    else { list = cards.filter(function (c) { return c.val === range.value; }); feelCount.textContent = "Cards at " + range.value + " out of 10, this season first."; }
    out.value = range.value;
    grid(feelGrid, seasonFirst(list));
  }
  range.addEventListener("input", function () { mode = "score"; setPressed(null); feel(); });
  var modeBtns = Array.prototype.slice.call(document.querySelectorAll("[data-mode]"));
  function setPressed(b) { modeBtns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); }
  modeBtns.forEach(function (b) {
    b.addEventListener("click", function () { mode = b.getAttribute("data-mode"); setPressed(b); feel(); });
  });
  feel();

  // 1b. find the word: pick a family, then narrow down
  var famBox = document.getElementById("deck-fam"), famStep = document.getElementById("deck-fam-step");
  var famOrder = function (c) { return c.val === "A" ? 11 : "JQK".indexOf(c.val) >= 0 ? 12 + "JQK".indexOf(c.val) : +c.val; };
  function families() {
    famStep.hidden = true; famBox.hidden = false; famBox.textContent = "";
    data.families.forEach(function (f) {
      var n = cards.filter(function (c) { return c.family === f.id; }).length;
      var b = el("button", { type: "button", "class": "deck-fambtn fam-" + f.id }, [
        el("b", { text: f.name }), el("span", { text: f.hint }), el("small", { text: n + " feelings" })]);
      b.addEventListener("click", function () { family(f); });
      famBox.appendChild(b);
    });
  }
  function family(f) {
    var list = cards.filter(function (c) { return c.family === f.id; }).sort(function (a, b) { return famOrder(a) - famOrder(b); });
    famBox.hidden = true; famStep.hidden = false;
    document.getElementById("deck-fam-name").textContent = f.name;
    document.getElementById("deck-fam-hint").textContent = f.hint + ". Which of these is closest?";
    var words = document.getElementById("deck-fam-words"); words.textContent = "";
    list.forEach(function (c) {
      var b = el("button", { type: "button", "class": "deck-word s-" + c.suit.toLowerCase() }, [
        el("b", { text: c.emotion }), el("span", { text: c.short })]);
      b.addEventListener("click", function () { open(c, b, list); });
      words.appendChild(b);
    });
    grid(document.getElementById("deck-fam-grid"), list);
    var h = document.getElementById("deck-fam-name");
    h.focus({ preventScroll: true });
    document.getElementById("panel-fam").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }
  document.getElementById("deck-fam-back").addEventListener("click", function () { families(); famBox.querySelector("button").focus(); });
  families();

  // 2. draw a card
  var drawBtn = document.getElementById("deck-draw-btn"), drawOut = document.getElementById("deck-draw-out");
  var onlySeason = document.getElementById("deck-only-season"), last = null;
  drawBtn.addEventListener("click", function () {
    var pool = onlySeason.checked ? cards.filter(function (c) { return c.suit === NOW; }) : cards;
    var c; do { c = pool[Math.floor(Math.random() * pool.length)]; } while (pool.length > 1 && c === last);
    last = c;
    drawOut.textContent = "";
    var b = el("button", { type: "button", "class": "deck-draw-card" + (reduce ? "" : " deck-flip"), "aria-label": label(c) + ". Open card." });
    b.appendChild(card(c));
    b.addEventListener("click", function () { open(c, b); });
    drawOut.appendChild(b);
    document.getElementById("deck-draw-live").textContent = "You drew the " + label(c) + ".";
  });
  document.getElementById("deck-season-name").textContent = NOW.toLowerCase();

  // 3. all 52
  var allGrid = document.getElementById("deck-all-grid"), q = document.getElementById("deck-q"), allCount = document.getElementById("deck-all-count");
  var season = "All";
  var chips = Array.prototype.slice.call(document.querySelectorAll("[data-season]"));
  function all() {
    var s = q.value.trim().toLowerCase();
    var list = cards.filter(function (c) {
      return (season === "All" || (season === "Now" ? inSeason(c) : c.suit === season)) &&
        (!s || (c.emotion + " " + c.tree + " " + c.latin + " " + c.short).toLowerCase().indexOf(s) >= 0);
    });
    allCount.textContent = list.length + (list.length === 1 ? " card" : " cards") + (season === "Now" ? " with something to see in " + MONTHS[MONTH - 1] : "");
    grid(allGrid, list);
  }
  chips.forEach(function (b) {
    b.addEventListener("click", function () {
      season = b.getAttribute("data-season");
      chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      all();
    });
  });
  q.addEventListener("input", all);
  all();
  fromHash();
})();
