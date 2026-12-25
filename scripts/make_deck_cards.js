// Makes the 1200 x 630 link-preview pictures for the tree deck: cards/treemotions.jpg and
// cards/treemotions--<slug>.jpg (one per card). Run after changing the cards or their pictures:
//   python3 -m http.server 8765   (in the repo folder, after building)
//   node scripts/make_deck_cards.js   (needs: npm install puppeteer-core, and Chrome)
const puppeteer = require("puppeteer-core");
const CHROME = process.env.CHROME || "/usr/bin/google-chrome";
(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
  const pg = await b.newPage();
  await pg.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
  await pg.goto("http://localhost:8765/treemotions/", { waitUntil: "networkidle0" });
  const slugs = await pg.evaluate(() => {
    const st = document.createElement("style");
    st.textContent = `body > * { display: none !important; }
      #share { display: flex !important; position: fixed; inset: 0; width: 1200px; height: 630px; background: #f3eee2; align-items: center; gap: 56px; padding: 0 64px; box-sizing: border-box; font-family: Inter, system-ui, sans-serif; color: #1e2a22; z-index: 9; }
      #share .cardbox { width: 390px; flex: 0 0 390px; } #share .cardbox .tcard { box-shadow: 0 8px 26px rgba(0,0,0,.25); }
      #share .fan { position: relative; width: 520px; height: 560px; flex: 0 0 520px; }
      #share .fan .tcard { position: absolute; width: 300px; top: 70px; box-shadow: 0 8px 26px rgba(0,0,0,.25); }
      #share .txt { flex: 1; min-width: 0; }
      #share .emo { font-size: 70px; font-weight: 800; line-height: 1.02; letter-spacing: -.01em; }
      #share .def { font-size: 30px; line-height: 1.3; font-style: italic; margin-top: 18px; color: #3e4a41; }
      #share .tree { font-size: 26px; margin-top: 26px; font-weight: 600; }
      #share .site { font-size: 22px; margin-top: 34px; color: #6a6452; letter-spacing: .02em; }
      #share .bar { width: 64px; height: 8px; border-radius: 4px; margin-bottom: 22px; }`;
    document.head.appendChild(st);
    const box = document.createElement("div"); box.id = "share"; document.body.appendChild(box);
    return JSON.parse(document.getElementById("deck-data").textContent).cards.map(c => c.slug);
  });
  const shot = async (name) => {
    await pg.evaluate(async () => { for (const i of document.querySelectorAll("#share img")) { i.loading = "eager"; if (!i.complete) await new Promise(r => { i.onload = i.onerror = r; }); } });
    await new Promise(r => setTimeout(r, 150));
    await pg.screenshot({ path: "cards/" + name + ".jpg", type: "jpeg", quality: 82, clip: { x: 0, y: 0, width: 1200, height: 630 } });
  };
  // the whole deck: three cards fanned out
  await pg.evaluate(() => {
    const box = document.getElementById("share"), all = [...document.querySelectorAll("#deck-all-grid .tcard")];
    const pick = ["Kama muta", "Flow", "Gratitude"].map(n => all.find(c => c.querySelector(".tc-emo").textContent === n));
    box.innerHTML = '<div class="fan"></div><div class="txt"><div class="emo"></div><div class="def"></div><div class="site">davidcharles.info/treemotions</div></div>';
    pick.forEach((c, i) => { const n = c.cloneNode(true); n.style.left = (i * 105) + "px"; n.style.transform = "rotate(" + (i - 1) * 7 + "deg)"; box.querySelector(".fan").appendChild(n); });
    box.querySelector(".emo").textContent = document.querySelector("h1").textContent.trim();
    box.querySelector(".def").textContent = document.querySelector('meta[name="description"]').content;
  });
  await shot("treemotions");
  for (const slug of slugs) {
    await pg.evaluate((slug) => {
      const data = JSON.parse(document.getElementById("deck-data").textContent).cards;
      const c = data.find(x => x.slug === slug);
      const el = [...document.querySelectorAll("#deck-all-grid .tcard")].find(t => t.querySelector(".tc-emo").textContent === c.emotion);
      const box = document.getElementById("share");
      const col = { Spring: "#a9cf7c", Summer: "#f0c548", Autumn: "#b24a22", Winter: "#2e4a68" }[c.suit];
      box.innerHTML = '<div class="cardbox"></div><div class="txt"><div class="bar"></div><div class="emo"></div><div class="def"></div><div class="tree"></div><div class="site">davidcharles.info/treemotions</div></div>';
      box.querySelector(".cardbox").appendChild(el.cloneNode(true));
      box.querySelector(".bar").style.background = col;
      box.querySelector(".emo").textContent = c.emotion;
      box.querySelector(".def").textContent = c.short;
      box.querySelector(".tree").textContent = c.tree + " · " + c.rank + " of " + c.suit;
    }, slug);
    await shot("treemotions--" + slug);
  }
  await b.close();
})();
