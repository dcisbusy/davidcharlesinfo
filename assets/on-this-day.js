/* /on-this-day/: a calendar of the year, and the stories published on the chosen day.
   The page is made by build_on_this_day() in scripts/extras.py; the stories are in /assets/on-this-day.json. */
(function () {
  var root = document.getElementById("otd");
  if (!root || !window.fetch) return;
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
                "November", "December"];
  var LENGTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];      // 29 February belongs here too
  var $ = function (id) { return document.getElementById(id); };
  var now = new Date(), thisYear = now.getFullYear(), today = { m: now.getMonth(), d: now.getDate() };
  var data = {}, day = fromHash() || today, shown = day.m;            // shown: the month on the calendar

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function key(x) { return pad(x.m + 1) + "-" + pad(x.d); }
  function name(x) { return x.d + " " + MONTHS[x.m]; }
  function same(a, b) { return a.m === b.m && a.d === b.d; }
  function fromHash() {
    var p = /^#(\d\d)-(\d\d)$/.exec(location.hash);
    if (!p) return null;
    var m = +p[1] - 1, d = +p[2];
    return m >= 0 && m < 12 && d >= 1 && d <= LENGTH[m] ? { m: m, d: d } : null;
  }
  function step(x, n) {
    var m = x.m, d = x.d + n;
    if (d < 1) { m = (m + 11) % 12; d = LENGTH[m]; }
    else if (d > LENGTH[m]) { m = (m + 1) % 12; d = 1; }
    return { m: m, d: d };
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function drawMonth() {
    $("otd-month").textContent = MONTHS[shown];
    root.querySelectorAll(".otd-m").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.m === shown); });
    var grid = $("otd-grid");
    grid.textContent = "";
    for (var d = 1; d <= LENGTH[shown]; d++) {
      var x = { m: shown, d: d }, n = (data[key(x)] || []).length, b = el("button", "otd-d", d), dots = el("i");
      b.type = "button";
      b.dataset.d = d;
      if (!n) b.classList.add("none");
      if (same(x, today)) b.classList.add("now");
      b.setAttribute("aria-pressed", same(x, day));
      b.setAttribute("aria-label", name(x) + ", " + (n ? n + (n === 1 ? " story" : " stories") : "no stories"));
      for (var i = 0; i < Math.min(n, 4); i++) dots.appendChild(el("b"));
      b.appendChild(dots);
      grid.appendChild(b);
    }
  }

  function ago(y) {
    var n = thisYear - y;
    return n === 0 ? "this year" : n === 1 ? "a year ago" : n + " years ago";
  }

  function story(x, i) {      // x: [year, title, address, photo, "newsletter" or "", excerpt]
    var li = el("li"), top = el("div", "otd-year"), y = el("a", "", x[0]), a = el("a", "otd-story");
    li.style.setProperty("--i", Math.min(i, 8));
    y.href = "/twenty-years/#y" + x[0];
    y.title = x[0] + " on the timeline";
    top.appendChild(y);
    top.appendChild(document.createTextNode(ago(x[0]) + (x[4] ? " \u00b7 newsletter" : "")));
    a.href = x[2];
    if (x[3]) {
      var img = el("img");
      img.alt = ""; img.loading = "lazy"; img.decoding = "async";
      img.onerror = function () { this.remove(); };
      img.src = x[3];
      a.appendChild(img);
    }
    a.appendChild(el("strong", "", x[1]));
    if (x[5]) a.appendChild(el("span", "", x[5]));
    li.appendChild(top);
    li.appendChild(a);
    return li;
  }

  function nearest(dir) {
    var x = day;
    for (var i = 0; i < 366; i++) { x = step(x, dir); if (data[key(x)]) return x; }
    return null;
  }

  function drawDay() {
    var items = (data[key(day)] || []).slice().reverse(), list = $("otd-list"), sub = $("otd-sub");
    $("otd-date").textContent = name(day);
    list.className = "otd-list";
    list.textContent = "";
    var old = root.querySelector(".otd-near");
    if (old) old.remove();
    if (items.length) {
      sub.textContent = (same(day, today) ? "Today \u00b7 " : "") + items.length + (items.length === 1 ? " story" : " stories");
      items.forEach(function (x, i) { list.appendChild(story(x, i)); });
      void list.offsetWidth;                                           // so the fade-in plays for each new day
      list.classList.add("in");
    } else {
      sub.textContent = (same(day, today) ? "Today \u00b7 " : "") + "Nothing published on this day yet. The nearest stories:";
      var near = el("div", "otd-near");
      [nearest(-1), nearest(1)].forEach(function (x) {
        if (!x) return;
        var b = el("button", "", name(x));
        b.type = "button";
        b.addEventListener("click", function () { go(x); });
        near.appendChild(b);
      });
      sub.after(near);
    }
    document.title = "On this day: " + name(day) + " | David Charles";
  }

  function go(x, fromCalendar) {
    day = x;
    shown = x.m;
    drawMonth();
    drawDay();
    try { history.replaceState(null, "", same(x, today) ? location.pathname : "#" + key(x)); } catch (e) {}
    if (fromCalendar && window.matchMedia("(max-width: 700px)").matches) {      // on a phone the stories are below
      var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      $("otd-day").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    }
  }

  root.querySelectorAll(".otd-m").forEach(function (b) {
    b.addEventListener("click", function () { shown = +b.dataset.m; drawMonth(); });
  });
  $("otd-pm").addEventListener("click", function () { shown = (shown + 11) % 12; drawMonth(); });
  $("otd-nm").addEventListener("click", function () { shown = (shown + 1) % 12; drawMonth(); });
  $("otd-pd").addEventListener("click", function () { go(step(day, -1)); });
  $("otd-nd").addEventListener("click", function () { go(step(day, 1)); });
  $("otd-today").addEventListener("click", function () { go(today, true); });
  $("otd-any").addEventListener("click", function () {
    var ks = Object.keys(data).filter(function (k) { return k !== key(day); });
    var k = ks[Math.floor(Math.random() * ks.length)].split("-");
    go({ m: +k[0] - 1, d: +k[1] }, true);
  });
  $("otd-grid").addEventListener("click", function (e) {
    var b = e.target.closest(".otd-d");
    if (!b) return;
    var d = +b.dataset.d;
    go({ m: shown, d: d }, true);
    root.querySelector('.otd-d[data-d="' + d + '"]').focus({ preventScroll: true });
  });
  $("otd-grid").addEventListener("keydown", function (e) {             // arrow keys move around the calendar
    var move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], b = e.target.closest(".otd-d");
    if (!move || !b) return;
    var to = root.querySelector('.otd-d[data-d="' + (+b.dataset.d + move) + '"]');
    if (to) { e.preventDefault(); to.focus(); }
  });
  window.addEventListener("hashchange", function () { var x = fromHash(); if (x) go(x); });

  fetch("/assets/on-this-day.json").then(function (r) { return r.json(); }).then(function (d) {
    data = d;
    drawMonth();
    drawDay();
  }).catch(function () { $("otd-sub").textContent = "The stories didn\u2019t load. Try refreshing the page."; });
})();
