/* Treemotions: the 'Ways to play' tab. Each game in data/treemotions-play.html has a
   <div class="play-tool" data-tool="…"> slot; this file fills each slot with a small online helper.
   It borrows the card drawing and the detail view from deck.js (window.Treemotions). */
(function () {
  "use strict";
  function start() {
    var T = window.Treemotions; if (!T) return;
    var cards = T.cards, el = T.el, bySlug = T.bySlug;
    var SEASONS = T.SEASONS, NOW = T.NOW;
    var VALS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
    var famName = {}; T.data.families.forEach(function (f) { famName[f.id] = f.name; });

    // ---- small helpers
    function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function pick(pool, not) { var p = pool.filter(function (c) { return (not || []).indexOf(c) < 0; }); return p[Math.floor(Math.random() * p.length)]; }
    function btn(text, cls, fn) { var b = el("button", { type: "button", "class": "deck-btn" + (cls ? " " + cls : ""), text: text }); if (fn) b.addEventListener("click", fn); return b; }
    function row(kids, cls) { return el("div", { "class": "play-row" + (cls ? " " + cls : "") }, kids); }
    function note(text) { return el("p", { "class": "play-note", text: text }); }
    function store(key, val) { try { if (val === undefined) return JSON.parse(localStorage.getItem("tm-" + key) || "null"); localStorage.setItem("tm-" + key, JSON.stringify(val)); } catch (e) { return null; } }
    function isCourt(c) { return "JQK".indexOf(c.val) >= 0; }
    function nameOf(c) { return c.rank + " of " + c.suit; }
    // a card small enough to sit in a row, with its name in readable type underneath; tap for the full card
    function mini(c, list, caption) {
      var b = el("button", { type: "button", "class": "play-mini", "aria-label": T.label(c) + ". Open card." }, [
        T.card(c), el("span", { "class": "play-cap" }, [el("b", { text: c.emotion }), el("small", { text: caption || nameOf(c) })])]);
      b.addEventListener("click", function () { T.open(c, b, list || [c]); });
      return b;
    }
    function minis(list, captions) { return el("div", { "class": "play-cards" }, list.map(function (c, i) { return mini(c, list, captions && captions[i]); })); }

    // ---- the stage: one card, as large as the screen allows, for holding up to a group
    var stage = document.getElementById("deck-stage");
    function stageOpen(build) {
      stage.textContent = "";
      var close = btn("Close", "play-x", function () { stage.close(); });
      var body = el("div", { "class": "stage-body" });
      stage.appendChild(el("div", { "class": "stage-bar" }, [close]));
      stage.appendChild(body);
      build(body);
      if (!stage.open) { if (stage.showModal) stage.showModal(); else stage.setAttribute("open", ""); }
      return body;
    }
    function bigCard(c) { var w = el("div", { "class": "stage-card" }); w.appendChild(T.card(c)); return w; }
    function showLarge(list, i, title) {
      i = i || 0;
      stageOpen(function (body) {
        function draw() {
          body.textContent = "";
          if (title) body.appendChild(el("p", { "class": "stage-title", text: typeof title === "function" ? title(i) : title }));
          body.appendChild(bigCard(list[i]));
          if (list.length > 1) body.appendChild(row([btn("‹ Previous", "", function () { i = (i - 1 + list.length) % list.length; draw(); }),
            el("span", { "class": "play-note", text: (i + 1) + " of " + list.length }),
            btn("Next ›", "", function () { i = (i + 1) % list.length; draw(); })], "stage-nav"));
        }
        draw();
      });
    }
    stage.addEventListener("click", function (e) { if (e.target === stage) stage.close(); });

    // ---- the picker: choose any card by name, with search and seasons
    var picker = document.getElementById("deck-picker");
    function choose(title, done, pool) {
      pool = pool || cards;
      picker.textContent = "";
      var q = el("input", { type: "search", "class": "deck-search", placeholder: "Search feelings or trees", "aria-label": "Search feelings or trees" });
      var list = el("div", { "class": "pick-list" });
      var season = "All";
      var chips = ["All"].concat(SEASONS).map(function (s) {
        var b = el("button", { type: "button", "class": "deck-chip", "aria-pressed": s === "All" ? "true" : "false", text: s });
        b.addEventListener("click", function () { season = s; chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); fill(); });
        return b;
      });
      function fill() {
        var s = q.value.trim().toLowerCase(); list.textContent = "";
        pool.filter(function (c) { return (season === "All" || c.suit === season) && (!s || (c.emotion + " " + c.tree + " " + c.short).toLowerCase().indexOf(s) >= 0); })
          .forEach(function (c) {
            var b = el("button", { type: "button", "class": "pick-item s-" + c.suit.toLowerCase() }, [
              el("b", { text: c.emotion }), el("span", { text: c.short }), el("small", { text: nameOf(c) + " · " + c.tree })]);
            b.addEventListener("click", function () { picker.close(); done(c); });
            list.appendChild(b);
          });
        if (!list.children.length) list.appendChild(note("No cards match."));
      }
      picker.appendChild(el("div", { "class": "pick-head" }, [el("h2", { text: title }), btn("Close", "play-x", function () { picker.close(); })]));
      picker.appendChild(q);
      if (pool.length > 13) picker.appendChild(el("div", { "class": "deck-row pick-chips" }, chips));
      picker.appendChild(list);
      q.addEventListener("input", fill);
      fill();
      if (picker.showModal) picker.showModal(); else picker.setAttribute("open", "");
      setTimeout(function () { q.focus(); }, 30);
    }
    picker.addEventListener("click", function (e) { if (e.target === picker) picker.close(); });

    // ---- pass the phone: deal cards to players one at a time, so only they see theirs
    function players(n, min, max, label) {
      var wrap = el("label", { "class": "play-num" }, [el("span", { text: label || "Players" })]);
      var inp = el("input", { type: "number", min: String(min), max: String(max), value: String(n), inputmode: "numeric" });
      wrap.appendChild(inp);
      wrap.get = function () { return Math.max(min, Math.min(max, parseInt(inp.value, 10) || n)); };
      return wrap;
    }
    function passPhone(hands, opts) {
      var who = 0, shown = false;
      stageOpen(function (body) {
        function draw() {
          body.textContent = "";
          if (who >= hands.length) {
            body.appendChild(el("p", { "class": "stage-title", text: opts.doneText || "Everyone has their cards." }));
            body.appendChild(row([btn("Show everyone’s cards", "", function () {
              body.textContent = "";
              hands.forEach(function (h, i) { body.appendChild(el("p", { "class": "stage-sub", text: "Player " + (i + 1) })); body.appendChild(minis(h)); });
            })]));
            return;
          }
          body.appendChild(el("p", { "class": "stage-title", text: "Player " + (who + 1) }));
          if (!shown) {
            body.appendChild(note(opts.passText || "Pass the phone to this player. Nobody else looks."));
            body.appendChild(row([btn("Show my cards", "primary", function () { shown = true; draw(); })]));
          } else {
            body.appendChild(minis(hands[who]));
            body.appendChild(note("Tap a card to read it in full. Remember yours, then hide them."));
            body.appendChild(row([btn(who + 1 < hands.length ? "Hide and pass on" : "Hide", "primary", function () { shown = false; who++; draw(); })]));
          }
        }
        draw();
      });
    }
    function deal(n, k, pool) { var d = shuffle(pool || cards), out = []; for (var i = 0; i < n; i++) out.push(d.slice(i * k, i * k + k)); return out; }

    // ---- the tools, one per game
    var TOOLS = {
      outof10: function (box) {
        box.appendChild(row([btn("Open ‘How are you?’", "primary", function () { goTab("tab-feel"); })]));
        box.appendChild(note("It shows the four cards for your number, this season first, with buttons for Mixed feelings and Hard to name."));
      },

      spread3: function (box) {
        var READS = [["Yesterday", "Today", "Tomorrow"], ["What I show", "What’s underneath", "What I need"], ["In my head", "In my body", "In my heart"]];
        var r = 0, spread = [];
        var sel = el("select", { "aria-label": "How to read the row" }, READS.map(function (x, i) { return el("option", { value: String(i), text: x.join(" · ") }); }));
        sel.addEventListener("change", function () { r = +sel.value; draw(); });
        var out = el("div", { "class": "play-spread" });
        function draw() {
          out.textContent = "";
          spread.forEach(function (c, i) {
            var slot = el("div", { "class": "play-slot" }, [el("p", { "class": "play-slot-h", text: READS[r][i] }), mini(c, spread)]);
            slot.appendChild(row([btn("Swap", "small", function () { spread[i] = pick(cards, spread); draw(); }),
              btn("Choose", "small", function () { choose(READS[r][i], function (c) { spread[i] = c; draw(); }); })]));
            out.appendChild(slot);
          });
        }
        box.appendChild(row([btn("Draw three", "primary", function () { spread = shuffle(cards).slice(0, 3); draw(); }),
          btn("Choose three", "", function () {
            spread = []; var k = 0;
            (function next() { if (k > 2) { draw(); return; } choose(READS[r][k], function (c) { spread.push(c); k++; next(); }); })();
          }), sel]));
        box.appendChild(out);
      },

      daily: function (box) {
        // every card of the season once before any repeats: a fixed shuffle of the suit, one card per day
        var d = new Date(), y = d.getFullYear(), m = d.getMonth();
        var startMonth = { Spring: 2, Summer: 5, Autumn: 8, Winter: 11 }[NOW];
        var sy = NOW === "Winter" && m < 2 ? y - 1 : y;
        var day = Math.floor((Date.UTC(y, m, d.getDate()) - Date.UTC(sy, startMonth, 1)) / 864e5);
        var suit = cards.filter(function (c) { return c.suit === NOW; });
        var seed = sy * 4 + SEASONS.indexOf(NOW) + 1;
        function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
        for (var i = suit.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = suit[i]; suit[i] = suit[j]; suit[j] = t; }
        var c = suit[day % suit.length];
        box.appendChild(note("Today’s card from the " + NOW.toLowerCase() + " suit (day " + (day % suit.length + 1) + " of " + suit.length + "; a new card at midnight, and the same one all day on any device):"));
        box.appendChild(minis([c]));
        box.appendChild(row([btn("Show it large", "", function () { showLarge([c], 0, "Today’s card"); })]));
      },

      findtree: function (box) {
        var out = el("div");
        function show(c) {
          out.textContent = "";
          out.appendChild(minis([c]));
          out.appendChild(note("Tap the card for when to look, the tree’s size and age, and what it’s used for."));
        }
        box.appendChild(row([btn("Draw a card", "primary", function () { show(pick(cards)); }), btn("Choose a card", "", function () { choose("Which tree?", show); })]));
        box.appendChild(out);
      },

      wordless: function (box) {
        var court = cards.filter(isCourt);
        var aside = store("aside") || [];
        var out = el("div", { "class": "play-check" });
        court.forEach(function (c) {
          var id = "aside-" + c.slug;
          var cb = el("input", { type: "checkbox", id: id }); cb.checked = aside.indexOf(c.slug) >= 0;
          cb.addEventListener("change", function () { aside = court.filter(function (x) { return document.getElementById("aside-" + x.slug).checked; }).map(function (x) { return x.slug; }); store("aside", aside); });
          var open = btn("Read", "small", function () { T.open(c, open, court); });
          out.appendChild(el("div", { "class": "play-check-row s-" + c.suit.toLowerCase() }, [cb, el("label", { "for": id }, [el("b", { text: c.emotion }), el("span", { text: c.short })]), open]));
        });
        box.appendChild(note("Tick any you’ve felt without knowing there was a word for it. Ticks stay on this device."));
        box.appendChild(out);
      },

      map: function (box) {
        var PILES = [["week", "Felt this week"], ["year", "Felt in the past year"], ["rare", "Rarely or never"]];
        var state = store("map") || {};
        var counts = el("p", { "class": "play-note", "aria-live": "polite" });
        var grid = el("div", { "class": "play-sort" });
        var picks = el("div");
        function tally() {
          var n = { week: 0, year: 0, rare: 0 }; for (var k in state) if (n[state[k]] !== undefined) n[state[k]]++;
          var left = cards.length - n.week - n.year - n.rare;
          counts.textContent = "This week " + n.week + " · past year " + n.year + " · rarely " + n.rare + (left ? " · still to sort " + left : " · all sorted");
          drawPicks();
        }
        cards.forEach(function (c) {
          var b = el("button", { type: "button", "class": "play-sort-item s-" + c.suit.toLowerCase() });
          function paint() {
            var p = state[c.slug]; b.setAttribute("data-pile", p || "");
            b.innerHTML = ""; b.appendChild(el("b", { text: c.emotion })); b.appendChild(el("small", { text: p ? PILES.filter(function (x) { return x[0] === p; })[0][1] : "Tap to sort" }));
          }
          b.addEventListener("click", function () {
            var i = PILES.map(function (x) { return x[0]; }).indexOf(state[c.slug]);
            if (i === PILES.length - 1) delete state[c.slug]; else state[c.slug] = PILES[i + 1][0];
            store("map", state); paint(); tally();
          });
          paint(); grid.appendChild(b);
        });
        var keep = store("mapkeep") || {};
        function drawPicks() {
          picks.textContent = "";
          var inPile = function (p) { return cards.filter(function (c) { return state[c.slug] === p; }); };
          [["more", "rare", "One from ‘rarely’ you’d like more of"], ["less", "week", "One from ‘this week’ you’d like less of"]].forEach(function (k) {
            var pool = inPile(k[1]);
            var c = keep[k[0]] && bySlug[keep[k[0]]];
            var slot = el("div", { "class": "play-slot" }, [el("p", { "class": "play-slot-h", text: k[2] })]);
            if (c) slot.appendChild(mini(c));
            slot.appendChild(btn(c ? "Change" : "Choose", "small", function () {
              if (!pool.length) { alert("Sort some cards into that pile first."); return; }
              choose(k[2], function (x) { keep[k[0]] = x.slug; store("mapkeep", keep); drawPicks(); }, pool);
            }));
            picks.appendChild(slot);
          });
          picks.className = "play-spread";
        }
        box.appendChild(note("Tap each feeling to move it: this week, then past year, then rarely, then back to unsorted. Your piles stay on this device."));
        box.appendChild(counts); box.appendChild(grid); box.appendChild(picks);
        box.appendChild(row([btn("Start again", "small", function () { if (confirm("Clear all three piles?")) { state = {}; keep = {}; store("map", state); store("mapkeep", keep); grid.textContent = ""; box.textContent = ""; TOOLS.map(box); } })]));
        tally();
      },

      charades: function (box) {
        var treeOnly = el("input", { type: "checkbox", id: "char-tree" });
        box.appendChild(row([btn("Draw a secret card", "primary", function () { secret(pick(cards), treeOnly.checked); }),
          el("label", { "for": "char-tree" }, [treeOnly, document.createTextNode(" Harder: act the tree")])]));
        box.appendChild(note("Only the actor looks. Everyone else guesses, then tap Reveal."));
      },

      pairs: function (box) {
        var suitsIn = players(2, 2, 4, "Suits"), playersIn = players(2, 1, 4, "Players");
        var board = el("div", { "class": "pairs" }), status = el("p", { "class": "play-note", "aria-live": "polite" });
        box.appendChild(row([suitsIn, playersIn, btn("New game", "primary", newGame)]));
        box.appendChild(status); box.appendChild(board);
        function newGame() {
          var suits = shuffle(SEASONS).slice(0, suitsIn.get()), np = playersIn.get();
          var deck = shuffle(cards.filter(function (c) { return suits.indexOf(c.suit) >= 0; }));
          var score = []; for (var i = 0; i < np; i++) score.push(0);
          var turn = 0, up = [], busy = false, left = deck.length;
          board.textContent = "";
          function say(extra) { status.textContent = (extra ? extra + " " : "") + (np > 1 ? "Player " + (turn + 1) + "’s turn. " + score.map(function (s, i) { return "P" + (i + 1) + ": " + s; }).join(" · ") : "Pairs: " + score[0]); }
          deck.forEach(function (c) {
            var t = el("button", { type: "button", "class": "pairs-tile", "aria-label": "Face-down card" });
            t.appendChild(el("span", { "class": "pairs-back", "aria-hidden": "true" }));
            t.appendChild(el("span", { "class": "pairs-face s-" + c.suit.toLowerCase() }, [el("b", { text: c.val }), el("span", { text: c.emotion })]));
            t.addEventListener("click", function () {
              if (busy || t.classList.contains("up") || t.classList.contains("gone")) return;
              t.classList.add("up"); t.setAttribute("aria-label", nameOf(c) + ": " + c.emotion); up.push([t, c]);
              if (up.length < 2) return;
              var a = up[0], b = up[1]; up = [];
              if (a[1].val === b[1].val) {
                score[turn]++; left -= 2; busy = true;
                setTimeout(function () {
                  a[0].classList.add("gone"); b[0].classList.add("gone");
                  stageOpen(function (body) {
                    body.appendChild(el("p", { "class": "stage-title", text: (np > 1 ? "Player " + (turn + 1) + ": a pair!" : "A pair!") }));
                    body.appendChild(minis([a[1], b[1]]));
                    body.appendChild(note("Which of the two have you had more of lately, or which would you rather feel, and why?"));
                    body.appendChild(row([btn("Carry on", "primary", function () { stage.close(); })]));
                  });
                  busy = false;
                  var more = deck.filter(function (x, i) { return !board.children[i].classList.contains("gone"); });
                  var vals = {}; more.forEach(function (x) { vals[x.val] = (vals[x.val] || 0) + 1; });
                  var canPair = Object.keys(vals).some(function (k) { return vals[k] > 1; });
                  if (!canPair) {
                    var best = Math.max.apply(null, score), win = score.map(function (s, i) { return s === best ? i + 1 : 0; }).filter(Boolean);
                    status.textContent = "Game over. " + (np > 1 ? (win.length > 1 ? "A draw between players " + win.join(" and ") : "Player " + win[0] + " wins") + " with " + best + " pairs." : score[0] + " pairs.");
                  } else say("Same player again.");
                }, 500);
              } else {
                busy = true;
                setTimeout(function () { a[0].classList.remove("up"); b[0].classList.remove("up"); a[0].setAttribute("aria-label", "Face-down card"); b[0].setAttribute("aria-label", "Face-down card"); busy = false; turn = (turn + 1) % np; say(); }, 1400);
              }
            });
            board.appendChild(t);
          });
          say();
        }
      },

      whoami: function (box) {
        var n = players(4, 2, 12);
        box.appendChild(row([n, btn("Deal", "primary", function () {
          var hands = deal(n.get(), 1), who = 0;
          stageOpen(function (body) {
            function step() {
              body.textContent = "";
              if (who >= hands.length) {
                body.appendChild(el("p", { "class": "stage-title", text: "Everyone has seen their card… on someone else’s face." }));
                body.appendChild(minis(hands.map(function (h) { return h[0]; }), hands.map(function (h, i) { return "Player " + (i + 1); })));
                return;
              }
              body.appendChild(el("p", { "class": "stage-title", text: "Player " + (who + 1) }));
              body.appendChild(note("Don’t look! Tap Ready, then lift the phone to your forehead with the screen facing out. The card appears after three seconds."));
              body.appendChild(row([btn("Ready", "primary", function () {
                body.textContent = ""; var k = 3;
                var cd = el("p", { "class": "stage-count", text: "3" }); body.appendChild(cd);
                var iv = setInterval(function () {
                  k--; if (k > 0) { cd.textContent = String(k); return; }
                  clearInterval(iv); body.textContent = "";
                  body.appendChild(bigCard(hands[who][0]));
                  body.appendChild(row([btn("Next player", "primary", function () { who++; step(); })], "stage-nav"));
                }, 1000);
              })]));
            }
            step();
          });
        })]));
        box.appendChild(note("For one phone passed round. With several phones, each player can use Draw a card instead."));
      },

      deal: function (box) {
        var n = players(3, 2, 6);
        box.appendChild(row([n, btn("Deal three each", "primary", function () {
          passPhone(deal(n.get(), 3), { doneText: "Everyone has their three cards. Who starts the story?" });
        })]));
      },

      patience: function (box) {
        var out = el("div");
        box.appendChild(row([btn("The card I got stuck on…", "primary", function () {
          choose("Which card were you stuck on?", function (c) {
            out.textContent = ""; out.appendChild(minis([c]));
            var t = el("p", { "class": "play-timer", "aria-live": "polite", text: "1:00" }); out.appendChild(t);
            var s = 60, iv = setInterval(function () { s--; t.textContent = "0:" + (s < 10 ? "0" : "") + s; if (s <= 0) { clearInterval(iv); t.textContent = "A minute well sat."; } }, 1000);
          });
        })]));
        box.appendChild(out);
        box.appendChild(note("Choose it, then sit with it while the minute runs."));
      },

      face: function (box) {
        var pool = cards.filter(function (c) { return !isCourt(c) && c.val !== "A"; });
        function word(c, calm) {
          stageOpen(function (body) {
            function draw(c) {
              body.textContent = "";
              body.appendChild(el("div", { "class": "stage-word s-" + c.suit.toLowerCase() }, [el("b", { text: c.emotion }), el("span", { text: c.short })]));
              body.appendChild(row([btn("Next feeling", "primary", function () { draw(pick(pool, [c])); }),
                btn("End on a calm one", "", function () { draw(bySlug[Math.random() < .5 ? "relaxation" : "serenity"]); })], "stage-nav"));
            }
            draw(c);
          });
        }
        box.appendChild(row([btn("Start", "primary", function () { word(pick(pool)); })]));
        box.appendChild(note("Big words for little readers: the 2 to 10 cards only."));
      },

      hunt: function (box) {
        var list = ["nostalgia", "pride", "interest", "love", "gratitude", "serenity"].map(function (s) { return bySlug[s]; }).filter(Boolean);
        var found = store("hunt") || [];
        var out = el("div", { "class": "play-check" });
        list.forEach(function (c) {
          var id = "hunt-" + c.slug, cb = el("input", { type: "checkbox", id: id }); cb.checked = found.indexOf(c.slug) >= 0;
          cb.addEventListener("change", function () { found = list.filter(function (x) { return document.getElementById("hunt-" + x.slug).checked; }).map(function (x) { return x.slug; }); store("hunt", found); });
          var open = btn("Read", "small", function () { T.open(c, open, list); });
          out.appendChild(el("div", { "class": "play-check-row s-" + c.suit.toLowerCase() }, [cb, el("label", { "for": id }, [el("b", { text: c.tree }), el("span", { text: c.emotion + ": " + c.sentence })]), open]));
        });
        box.appendChild(note("Tick each tree when you find it. Ticks stay on this device."));
        box.appendChild(out);
      },

      bedtime: function (box) {
        var mine = null, yours = null, out = el("div", { "class": "play-spread" });
        function draw() {
          out.textContent = "";
          [["My card", function () { return mine; }, function (c) { mine = c; }], ["Your card", function () { return yours; }, function (c) { yours = c; }]].forEach(function (s) {
            var slot = el("div", { "class": "play-slot" }, [el("p", { "class": "play-slot-h", text: s[0] })]);
            if (s[1]()) slot.appendChild(mini(s[1]()));
            slot.appendChild(btn(s[1]() ? "Change" : "Choose", "small", function () { choose(s[0], function (c) { s[2](c); draw(); }); }));
            out.appendChild(slot);
          });
        }
        draw();
        box.appendChild(out);
        box.appendChild(row([btn("Swap cards", "primary", function () { var l = [mine, yours].filter(Boolean); if (l.length) showLarge(l, 0, function (i) { return l.length > 1 ? ["My card", "Your card"][i] : "Tonight’s card"; }); })]));
      },

      checkin: function (box) {
        box.appendChild(row([btn("Spread the deck", "primary", function () {
          stageOpen(function (body) {
            body.appendChild(el("p", { "class": "stage-title", text: "Pick the card for how you’re arriving." }));
            var g = el("div", { "class": "play-sort" });
            cards.forEach(function (c) {
              var b = el("button", { type: "button", "class": "play-sort-item s-" + c.suit.toLowerCase() }, [el("b", { text: c.emotion }), el("small", { text: c.tree })]);
              b.addEventListener("click", function () { showLarge([c], 0, "Hold it up and say its name"); });
              g.appendChild(b);
            });
            body.appendChild(g);
          });
        })]));
        box.appendChild(note("On a big screen or a phone passed round: tap a feeling to show it large."));
      },

      checkout: function (box) {
        var pile = [];
        var out = el("div");
        function draw() {
          out.textContent = "";
          if (!pile.length) { out.appendChild(note("The group’s pile is empty.")); return; }
          out.appendChild(el("p", { "class": "play-slot-h", text: "The group’s pile: " + pile.length + (pile.length === 1 ? " card" : " cards") }));
          out.appendChild(minis(pile));
          var fam = {}; pile.forEach(function (c) { fam[c.family] = (fam[c.family] || 0) + 1; });
          var nums = pile.filter(function (c) { return /^\d+$/.test(c.val); }).map(function (c) { return +c.val; });
          var avg = nums.length ? Math.round(nums.reduce(function (a, b) { return a + b; }, 0) / nums.length * 10) / 10 : null;
          out.appendChild(note("Portrait of the day: " + Object.keys(fam).sort(function (a, b) { return fam[b] - fam[a]; }).map(function (k) { return famName[k] + " " + fam[k]; }).join(" · ") +
            (avg ? ". The numbered cards average " + avg + " out of 10." : ".")));
        }
        box.appendChild(row([btn("A card for me", "primary", function () { choose("A card for me", function (c) { showLarge([c], 0, "For me"); }); }),
          btn("A card for us", "primary", function () { choose("A card for us", function (c) { pile.push(c); draw(); }); }),
          btn("Clear the pile", "small", function () { pile = []; draw(); })]));
        box.appendChild(out);
        draw();
      },

      ithink: function (box) {
        box.appendChild(row([btn("Start", "primary", function () {
          var got = {};
          var steps = [["A", "A: pick the card you think B is feeling", "aForB"], ["A", "A: now pick your own", "aSelf"],
                       ["B", "B: pick the card you think A is feeling", "bForA"], ["B", "B: now pick your own", "bSelf"]];
          var k = 0;
          stageOpen(function (body) {
            function next() {
              body.textContent = "";
              if (k >= steps.length) { reveal(); return; }
              var s = steps[k];
              if (k === 2) body.appendChild(note("Pass the phone to B."));
              body.appendChild(el("p", { "class": "stage-title", text: s[1] }));
              body.appendChild(row([btn("Choose secretly", "primary", function () { choose(s[1], function (c) { got[s[2]] = c; k++; next(); }); })]));
            }
            function reveal() {
              body.appendChild(el("p", { "class": "stage-title", text: "Turn them over" }));
              [["A thought B feels", got.aForB, "B says", got.bSelf], ["B thought A feels", got.bForA, "A says", got.aSelf]].forEach(function (r) {
                var same = r[1] === r[3], near = !same && r[1].family === r[3].family;
                body.appendChild(el("div", { "class": "play-spread" }, [
                  el("div", { "class": "play-slot" }, [el("p", { "class": "play-slot-h", text: r[0] }), mini(r[1])]),
                  el("div", { "class": "play-slot" }, [el("p", { "class": "play-slot-h", text: r[2] }), mini(r[3])])]));
                body.appendChild(note(same ? "The same card." : near ? "Different cards, same family (" + famName[r[1].family] + ")." : "Different. Worth asking about."));
              });
            }
            next();
          });
        })]));
        box.appendChild(note("For two people and one phone."));
      },

      walk: function (box) {
        var n = players(4, 2, 12);
        box.appendChild(row([n, btn("Deal three each", "primary", function () {
          var hands = deal(n.get(), 3);
          stageOpen(function (body) {
            body.appendChild(el("p", { "class": "stage-title", text: "Everyone’s three cards" }));
            hands.forEach(function (h, i) { body.appendChild(el("p", { "class": "stage-sub", text: "Player " + (i + 1) })); body.appendChild(minis(h)); });
            body.appendChild(note("Keep this screen for the walk: tap a card to read it aloud when you pass its tree."));
          });
        })]));
      }
    };

    // a secret card: the actor presses and holds to look; Reveal shows everyone
    function secret(c, treeOnly) {
      stageOpen(function (body) {
        body.appendChild(el("p", { "class": "stage-title", text: treeOnly ? "Act the tree" : "Act the feeling" }));
        var peek = el("button", { type: "button", "class": "stage-peek" }, [el("span", { text: "Actor only: press and hold to look" })]);
        var inside = treeOnly ? el("div", { "class": "stage-word s-" + c.suit.toLowerCase() }, [el("b", { text: c.tree }), el("span", { text: c.sentence })]) : bigCard(c);
        inside.hidden = true;
        function on(e) { e.preventDefault(); inside.hidden = false; peek.hidden = true; }
        function off() { inside.hidden = true; peek.hidden = false; }
        peek.addEventListener("pointerdown", on);
        inside.addEventListener("pointerup", off); inside.addEventListener("pointerleave", off); inside.addEventListener("pointercancel", off);
        document.addEventListener("pointerup", function up() { if (!stage.open) document.removeEventListener("pointerup", up); else off(); });
        body.appendChild(peek); body.appendChild(inside);
        body.appendChild(row([btn("Reveal to everyone", "primary", function () { body.textContent = ""; body.appendChild(bigCard(c)); body.appendChild(row([btn("Next card", "primary", function () { secret(pick(cards, [c]), treeOnly); })], "stage-nav")); }),
          btn("Skip", "", function () { secret(pick(cards, [c]), treeOnly); })], "stage-nav"));
      });
    }

    function goTab(id) { var t = document.getElementById(id); if (t) { t.click(); t.scrollIntoView({ behavior: T.reduce ? "auto" : "smooth", block: "start" }); } }

    // fill each slot the first time its game is opened
    Array.prototype.forEach.call(document.querySelectorAll(".play-game"), function (d) {
      var slot = d.querySelector(".play-tool"); if (!slot) return;
      var made = false;
      function make() { if (made || !d.open) return; made = true; var f = TOOLS[slot.getAttribute("data-tool")]; if (f) { slot.appendChild(el("p", { "class": "play-tool-h", text: "Play here" })); f(slot); } }
      d.addEventListener("toggle", make); make();
    });
    // a link to /treemotions/#play-… opens that game
    function fromHash() {
      var h = decodeURIComponent(location.hash.slice(1));
      if (h !== "play" && h.indexOf("play-") !== 0) return;
      T.show(document.getElementById("tab-play"));
      var g = document.getElementById(h);
      if (g && g.tagName === "DETAILS") { g.open = true; g.scrollIntoView({ block: "start" }); }
    }
    window.addEventListener("hashchange", fromHash);
    fromHash();
  }
  if (window.Treemotions) start(); else document.addEventListener("treemotions:ready", start);
})();
