// 카드뉴스.md 대본을 읽어 cards.html 을 만들고, Playwright로 cards/01.png ~ 05.png (1080×1350) 를 저장해요.
// 사용: node make-cards.cjs
const fs = require("node:fs"), path = require("node:path"), { pathToFileURL } = require("node:url");
let pw; try { pw = require("playwright"); } catch { pw = require(path.join(process.env.APPDATA, "npm/node_modules/playwright")); }
const at = (...p) => path.join(__dirname, ...p);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const cards = fs.readFileSync(at("카드뉴스.md"), "utf8").split(/^## \d장\s*$/m).slice(1).map((part) => {
  const pick = (k) => [...part.matchAll(new RegExp(`^- ${k}:\\s*(.+)$`, "gm"))].map((m) => esc(m[1].trim()));
  return { title: (pick("제목")[0] || "").split("/").map((s) => s.trim()).join("<br>"), lines: pick("문장") };
});
if (cards.length !== 5) throw new Error(`대본이 5장이어야 해요 (지금 ${cards.length}장)`);

// 그림: 케이크 조각 (가로 200, 세로 170)
const slice = (x, y, s = 1, old = false) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M0 60 Q0 40 20 38 L180 38 Q200 40 200 60 L200 170 L0 170Z" fill="${old ? "#CDBE9B" : "#F2B84B"}"/>
  <rect y="98" width="200" height="22" fill="${old ? "#E4DABF" : "#FFFDF6"}"/>
  ${[30, 85, 140].map((i) => `<path d="M${i} 101h32q-3 16-16 16t-16-16z" fill="${old ? "#9C8B72" : "#D63A35"}"/>`).join("")}
  <path d="M0 66 Q0 34 26 34 H174 Q200 34 200 66 q-8 16-20 2 q-14 22-30 0 q-16 14-30 0 q-16 24-34 0 q-14 14-28 0 q-18 20-30 0 q-16 14-28-2z" fill="${old ? "#E4DABF" : "#FFFDF6"}"/>
  <path d="M100 -22 q38 2 34 30 q-8 26-34 32 q-26-6-34-32 q-4-28 34-30z" fill="${old ? "#9C8B72" : "#D63A35"}"/>
  <path d="M76 -22 q12 12 24 2 q12 10 24-2 q-10-14-24-12 q-14-2-24 12z" fill="${old ? "#85805F" : "#5F8A4C"}"/></g>`;
const ink = `stroke="#4A2A1C" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"`;
const art = {
  2: `<path d="M20 520H470" ${ink}/>${slice(120, 350)}
    <path d="M276 386V262" stroke="#D63A35" stroke-width="15" stroke-linecap="round"/>
    <path d="M276 236q-26-28 0-54t0-58q-18-22 2-46" fill="none" ${ink} opacity=".45"/>
    <path d="M400 290q75-70 165-28" fill="none" ${ink}/><path d="M528 226l40 37-50 20" fill="none" ${ink}/>
    <rect x="610" y="10" width="300" height="510" rx="34" fill="#FFFDF6" ${ink}/>
    <rect x="640" y="40" width="240" height="450" rx="16" fill="#CFE3E2"/>
    <path d="M640 190H880M640 360H880" ${ink}/>
    <rect x="662" y="222" width="196" height="132" rx="14" fill="#fff" fill-opacity=".75" ${ink}/>${slice(702, 247, 0.58)}
    <path d="M690 184v-62q0-12 10-20v-22h34v22q10 8 10 20v62z" fill="#FFFDF6" ${ink}/><circle cx="810" cy="150" r="30" fill="#E98B3A"/>
    <rect x="680" y="410" width="160" height="46" rx="10" fill="#F2B84B"/>`,
  3: `<path d="M250 40h420q14 0 12 16l-22 196H260L238 56q-2-16 12-16z" fill="#fff" fill-opacity=".8" ${ink}/>
    <path d="M222 252H698" ${ink}/>
    <path d="M310 90l14 110" ${ink} opacity=".25"/>
    <path d="M170 150v130M140 248l30 34 30-34M750 150v130M720 248l30 34 30-34" fill="none" stroke="#D63A35" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    ${slice(360, 318)}
    <path d="M220 488H700v22q0 14-14 14H234q-14 0-14-14z" fill="#CFE3E2" ${ink}/>
    <text x="460" y="165" text-anchor="middle">통</text><text x="740" y="524">뚜껑</text>`,
  4: ["하루", "이틀", "사흘"].map((d, i) => { const x = 10 + i * 315, old = i === 2; return `
    <rect x="${x}" y="40" width="270" height="440" rx="20" fill="${old ? "#EADFC5" : "#CFE3E2"}" ${ink}/>
    <path d="M${x} 150V60q0-20 20-20h230q20 0 20 20v90z" fill="${old ? "#9C8B72" : "#D63A35"}" ${ink}/>
    <path d="M${x + 70} 15v50M${x + 200} 15v50" ${ink}/>
    <text x="${x + 135}" y="122" text-anchor="middle" style="fill:#FFFDF6">${d}</text>
    ${slice(x + 47, 268, 0.88, old)}
    ${old ? `<path d="M${x + 30} 190L${x + 240} 455M${x + 240} 190L${x + 30} 455" stroke="#D63A35" stroke-width="20" stroke-linecap="round"/>` : ""}`; }).join(""),
};
const says = (lines) => lines.map((l) => `<p>${l}</p>`).join("");
const tip = (c, n) => `<section class="card"><h2><b>${n - 1}</b>${c.title}</h2>
  <svg viewBox="-5 0 930 540">${art[n]}</svg><div class="say">${says(c.lines)}</div></section>`;
const last = cards[4], save = last.lines[last.lines.length - 1];

const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><title>카드뉴스</title>
<link href="https://fonts.googleapis.com/css2?family=Jua&display=block" rel="stylesheet">
<style>
:root{--cat:url("data:image/png;base64,${fs.readFileSync(at("표지배경.png")).toString("base64")}")}
*{box-sizing:border-box;margin:0}
body{background:#d8cdb6;font-family:Jua,sans-serif;color:#4A2A1C;word-break:keep-all}
.card{position:relative;width:1080px;height:1350px;overflow:hidden;background:#F8EACB;padding:84px 80px 76px;margin-bottom:40px;display:flex;flex-direction:column}
h1,h2{font-weight:400;line-height:1.14;letter-spacing:-.02em}
h1{font-size:150px;text-align:center}
h2{font-size:142px;position:relative;padding-left:148px}
h2 b{position:absolute;left:0;top:12px;width:116px;height:132px;line-height:142px;border-radius:26px;background:#D63A35;color:#FFFDF6;text-align:center;font-weight:400;font-size:104px}
.card svg{width:100%;flex:1;min-height:0;margin:44px 0 40px}
svg text{font:58px Jua;fill:#4A2A1C}
.say p{font-size:57px;line-height:1.36}
.cover{background:#F8EACB var(--cat) center bottom/cover;padding-top:58px}
.cover p{font-size:46px;text-align:center;margin-top:26px}
.end h1{text-align:left}
.end .say{margin-top:34px}
.mark{position:absolute;left:80px;bottom:76px;width:400px;height:650px;background:#D63A35;padding:18px 18px 0;clip-path:polygon(0 0,100% 0,100% 100%,50% 82%,0 100%)}
.mark i{display:block;height:100%;background:var(--cat) 50% 54%/900px;clip-path:polygon(0 0,100% 0,100% 96%,50% 78%,0 96%)}
.save{position:absolute;left:540px;bottom:350px;font-size:104px;line-height:1.16;color:#C22E2A}
</style>
<section class="card cover"><h1>${cards[0].title}</h1>${says(cards[0].lines)}</section>
${[2, 3, 4].map((n) => tip(cards[n - 1], n)).join("\n")}
<section class="card end"><h1>${last.title}</h1><div class="say">${says(last.lines.slice(0, -1))}</div>
<div class="mark"><i></i></div><div class="save">${save.replace(" ", "<br>")}</div></section></html>`;
fs.writeFileSync(at("cards.html"), html);

(async () => {
  fs.mkdirSync(at("cards"), { recursive: true });
  const b = await pw.chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  await p.goto(pathToFileURL(at("cards.html")).href, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  const fontOk = await p.evaluate(() => [...document.fonts].some((f) => f.family.includes("Jua") && f.status === "loaded"));
  if (!fontOk) console.log("주의: Jua 글꼴을 못 불러왔어요. 인터넷 연결을 확인하세요.");
  const els = await p.$$(".card");
  for (let i = 0; i < els.length; i++) {
    const over = await els[i].evaluate((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1 || [...e.querySelectorAll("svg")].some((s) => s.clientHeight < 380));
    await els[i].screenshot({ path: at("cards", `0${i + 1}.png`) });
    console.log(`cards/0${i + 1}.png${over ? "  주의: 글이 길어 넘쳐요. 문장을 줄이세요." : ""}`);
  }
  await b.close();
})();
