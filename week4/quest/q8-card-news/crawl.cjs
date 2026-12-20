// 네이버를 Playwright로 검색해 자료원본.json 에 남겨요. 사용: node crawl.cjs 검색어1 검색어2 ...
const fs = require("node:fs"), path = require("node:path");
let pw; try { pw = require("playwright"); } catch { pw = require(path.join(process.env.APPDATA, "npm/node_modules/playwright")); }
(async () => {
  const b = await pw.chromium.launch({ headless: true });
  const p = await b.newPage({ locale: "ko-KR", timezoneId: "Asia/Seoul", viewport: { width: 1280, height: 1400 } });
  const out = [];
  for (const q of process.argv.slice(2)) {
    const url = /^http/.test(q) ? q : "https://search.naver.com/search.naver?query=" + encodeURIComponent(q);
    try {
      await p.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
      await p.waitForTimeout(2000);
      const f = p.frames().find((f) => f.name() === "mainFrame") || p.mainFrame();
      const r = await f.evaluate(() => { const m = document.querySelector("#main_pack, #dic_area, .se-main-container, section.news_view") || document.body;
        return { text: m.innerText, links: [...m.querySelectorAll("a[href^=http]")].map((a) => ({ t: a.innerText.trim(), h: a.href })).filter((a) => a.t.length > 12) }; });
      out.push({ q, url, at: new Date().toLocaleString("ko-KR"), ...r });
    } catch (e) { out.push({ q, url, error: e.message }); }
  }
  fs.writeFileSync(path.join(__dirname, "자료원본.json"), JSON.stringify(out, null, 1));
  for (const o of out) { console.log("\n#####", o.q, o.error || ""); console.log((o.text || "").replace(/\n+/g, "\n").slice(0, 4500)); for (const l of (o.links || []).slice(0, 40)) console.log("-", l.t.replace(/\s+/g, " ").slice(0, 60), l.h.slice(0, 140)); }
  await b.close();
})();
