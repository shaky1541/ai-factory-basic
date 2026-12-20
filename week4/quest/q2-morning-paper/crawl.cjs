// 네이버를 Playwright로 돌며 날씨·시세·뉴스 원문을 모아 취재원본.json 과 캡처로 남겨요.
// 사용: node crawl.cjs [뉴스검색어] [동네]
const fs = require("node:fs"), path = require("node:path");
let pw; try { pw = require("playwright"); } catch { pw = require(path.join(process.env.APPDATA, "npm/node_modules/playwright")); }
const topic = process.argv[2] || "부동산", place = process.argv[3] || "서울시 용산구";
const q = (s, extra = "") => `https://search.naver.com/search.naver?${extra}query=${encodeURIComponent(s)}`;
const pages = [
  ["날씨", q(place + " 날씨")],
  ["삼성전자", "https://finance.naver.com/item/main.naver?code=005930"],
  ["엔비디아", q("엔비디아 주가")],
  ["비트코인", q("비트코인 시세")],
  ["뉴스", q(topic, "where=news&sort=0&pd=4&")],
];
const now = () => new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });
(async () => {
  const b = await pw.chromium.launch({ headless: true });
  const ctx = await b.newContext({ locale: "ko-KR", timezoneId: "Asia/Seoul", viewport: { width: 1280, height: 1400 } });
  const out = { topic, place, items: {} };
  await Promise.all(pages.map(async ([name, url]) => {
    const p = await ctx.newPage();
    try {
      await p.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
      await p.waitForTimeout(2500);
      const text = await p.evaluate(() => (document.querySelector("#main_pack, #middle") || document.body).innerText);
      const links = name !== "뉴스" ? [] : await p.evaluate(() => [...document.querySelectorAll("#main_pack a[href]")]
        .map((a) => ({ t: a.innerText.trim(), h: a.href })).filter((a) => a.t.length > 5 && /^http/.test(a.h)));
      out.items[name] = { url, at: now(), text, links };
      await p.screenshot({ path: path.join(__dirname, "취재캡처", name + ".png") });
      console.log(name, "ok", text.length);
    } catch (e) { console.log(name, "실패", e.message); }
  }));
  fs.writeFileSync(path.join(__dirname, "취재원본.json"), JSON.stringify(out, null, 1));
  await b.close();
})();
