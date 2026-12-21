// 쇼핑몰에서 모자란 재료를 검색해 상품 이름, 가격, 링크를 모은다.
// 검색만 한다. 로그인, 장바구니, 결제는 하지 않는다.
// 실행: node coupang-search.cjs "검색어1" "검색어2" ...          (쿠팡)
//       node coupang-search.cjs --kurly "검색어1" "검색어2" ...  (마켓컬리)
// 쿠팡은 2026-12-21에 Access Denied로 막혀서 마켓컬리로 바꿔 검색했다.
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');
const globalRoot = execSync('npm root -g').toString().trim();
const { chromium } = require(path.join(globalRoot, 'playwright'));

const useKurly = process.argv.includes('--kurly');
const queries = process.argv.slice(2).filter((a) => a !== '--kurly');
const SITE = useKurly
  ? { name: 'kurly', search: 'https://www.kurly.com/search?sword=', link: 'a[href*="/goods/"]', idRe: 'goods/(\\d+)', product: 'https://www.kurly.com/goods/' }
  : { name: 'coupang', search: 'https://www.coupang.com/np/search?q=', link: 'a[href*="/vp/products/"]', idRe: 'products/(\\d+)', product: 'https://www.coupang.com/vp/products/' };
const outDir = path.join(__dirname, '쇼핑캡처');
fs.mkdirSync(outDir, { recursive: true });

(async () => {
  let browser;
  try {
    browser = await chromium.launch({ headless: false, channel: 'chrome' });
  } catch {
    browser = await chromium.launch({ headless: false });
  }
  const context = await browser.newContext({ locale: 'ko-KR', viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const results = {};

  for (const [i, q] of queries.entries()) {
    try {
      await page.goto(SITE.search + encodeURIComponent(q), { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForSelector(SITE.link, { timeout: 20000 });
    } catch (e) {
      console.error(`[${q}] 상품 목록을 못 찾음: ${e.message.split('\n')[0]}`);
    }
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(outDir, `${SITE.name}_${String(i + 1).padStart(2, '0')}_${q}.png`) });

    const items = await page.$$eval(
      SITE.link,
      (as, cfg) => {
        const seen = new Set();
        const list = [];
        for (const a of as) {
          const id = (a.href.match(new RegExp(cfg.idRe)) || [])[1];
          if (!id || seen.has(id)) continue;
          const text = (a.innerText || '').trim();
          const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
          const prices = [...text.matchAll(/([\d,]{3,})\s*원/g)].map((m) => parseInt(m[1].replace(/,/g, ''), 10));
          const name = lines.find((l) => l.length > 6 && !/원$|%$|후기|샛별|낮배송|^\d/.test(l)) || '';
          if (!name || !prices.length) continue;
          seen.add(id);
          // 할인가와 정가가 같이 있으면 작은 값(할인가)을 쓴다
          list.push({ name, price: Math.min(...prices), prices, url: cfg.product + id, lines: lines.slice(0, 8) });
          if (list.length >= 8) break;
        }
        return list;
      },
      SITE,
    );
    results[q] = items;
    console.log(`[${q}] ${items.length}개`);
    await page.waitForTimeout(2000 + Math.random() * 2000);
  }

  fs.writeFileSync(path.join(__dirname, `쇼핑원본_${SITE.name}.json`), JSON.stringify(results, null, 2));
  await browser.close();
})();
