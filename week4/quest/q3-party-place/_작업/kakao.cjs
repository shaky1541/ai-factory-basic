// 카카오맵 장소 페이지(공개 정보)를 Playwright로 읽어 카카오원본.json 에 모아요. 6곳씩 동시에 읽어요.
// 사용: node kakao.cjs 장소ID [장소ID ...]
const fs = require("node:fs"), path = require("node:path");
let pw; try { pw = require("playwright"); } catch { pw = require(path.join(process.env.APPDATA, "npm/node_modules/playwright")); }
const file = path.join(__dirname, "카카오원본.json");
const out = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
const ids = process.argv.slice(2);
async function read(p, id) {
  await p.goto("https://map.kakao.com/place/" + id, { waitUntil: "domcontentloaded", timeout: 20000 });
  let f;
  for (let i = 0; i < 24 && !f; i++) {
    await p.waitForTimeout(500);
    for (const x of p.frames()) if (x !== p.mainFrame() && (await x.evaluate(() => document.body?.innerText || "").catch(() => "")).includes("장소 기본 정보")) f = x;
  }
  if (!f) throw new Error("장소 프레임을 못 찾음");
  await p.waitForTimeout(800);
  const text = () => f.evaluate(() => document.body.innerText);
  const open = async (name) => {
    const t = f.locator("a,button").filter({ hasText: name }).first();
    if (!(await t.count())) return "";
    await t.click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(1300); return text();
  };
  const r = { url: "https://place.map.kakao.com/" + id, at: new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }), home: await text() };
  const h = f.locator("a,button").filter({ hasText: /^\s*펼치기\s*$/ }).first();
  if (await h.count()) { await h.click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(600); r.hours = (await text()).split("장소 기본 정보")[1]?.slice(0, 900); }
  r.menu = await open(/^\s*메뉴\s*$/);
  r.review = await open(/^\s*후기\s*$/);
  for (let i = 0; i < 3; i++) { await f.evaluate(() => { const s = document.scrollingElement; s.scrollTop = s.scrollHeight; }); await p.waitForTimeout(500); }
  r.review = await text();
  await open(/^\s*홈\s*$/);
  r.info = await open(/정보 전체보기/);
  return r;
}
(async () => {
  const b = await pw.chromium.launch({ headless: true });
  await Promise.all([0, 1, 2, 3, 4, 5].map(async () => {
    const p = await b.newPage({ locale: "ko-KR", timezoneId: "Asia/Seoul", viewport: { width: 1280, height: 1000 } });
    for (let id; (id = ids.shift()); ) {
      try { const r = (out[id] = await read(p, id)); console.log(id, r.home.length, r.menu.length, r.review.length, r.info.length); }
      catch (e) { console.log(id, "실패", e.message.slice(0, 120)); }
    }
  }));
  fs.writeFileSync(file, JSON.stringify(out, null, 1)); await b.close();
})();
