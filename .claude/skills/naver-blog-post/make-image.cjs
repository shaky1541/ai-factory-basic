// 블로그 이미지 만들기: fal.ai(Nano Banana) 그림 + (선택) 한글 문구 얹기
// 사용: node make-image.cjs <설정.json>
// 설정: { "out": "card.png", "prompt": "영어 프롬프트", "aspect": "16:9",
//         "text": { "kicker": "작은 윗줄", "title": "큰 제목\n두 줄 가능", "sub": "아랫줄", "left": 96, "top": 120, "color": "#2b2420", "accent": "#b3261e" } }
// <이름>_원본.png(글자 없는 그림)가 이미 있으면 다시 만들지 않고 문구만 새로 얹는다.
const fs = require("node:fs");
const path = require("node:path");

function falKey() {
  if (process.env.FAL_KEY) return process.env.FAL_KEY;
  const env = path.join(__dirname, "..", "..", "..", ".env");
  const m = fs.existsSync(env) && fs.readFileSync(env, "utf8").match(/^FAL_KEY\s*=\s*"?([^"\r\n]+)"?/m);
  if (!m) throw new Error("FAL_KEY가 없어요 (.env 확인).");
  return m[1].trim();
}
function pw() {
  try { return require("playwright"); } catch { return require(path.join(process.env.APPDATA || "", "npm", "node_modules", "playwright")); }
}
const esc = (s = "") => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>");

(async () => {
  const cfgPath = path.resolve(process.argv[2] || "");
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
  const out = path.resolve(path.dirname(cfgPath), cfg.out);
  const raw = out.replace(/\.png$/, "_원본.png");
  if (raw === out) throw new Error("out은 .png 파일이어야 해요.");
  if (!fs.existsSync(raw)) {
    const res = await fetch("https://fal.run/fal-ai/nano-banana", {
      method: "POST",
      headers: { Authorization: `Key ${falKey()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: cfg.prompt + " Absolutely no text, no letters, no stamps, no watermark, no border.", num_images: 1, aspect_ratio: cfg.aspect || "16:9", output_format: "png" }),
    });
    if (!res.ok) throw new Error(`fal 실패 (${res.status}): ${(await res.text()).slice(0, 200)}`);
    const url = (await res.json()).images?.[0]?.url;
    if (!url) throw new Error("이미지 주소 없음");
    fs.writeFileSync(raw, Buffer.from(await (await fetch(url)).arrayBuffer()));
  }
  if (!cfg.text) { fs.copyFileSync(raw, out); return console.log("완성:", out); }
  const t = { left: 96, top: 120, color: "#2b2420", accent: "#b3261e", ...cfg.text };
  const buf = fs.readFileSync(raw);
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20); // PNG 크기
  const b = await pw().chromium.launch();
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<link href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap" rel="stylesheet">
<body style="margin:0;width:${w}px;height:${h}px;background:url(data:image/png;base64,${buf.toString("base64")}) 0 0/100% 100%;font-family:'Gowun Batang','Batang',serif;color:${t.color}">
<div style="position:absolute;left:${+t.left}px;top:${+t.top}px">
<div style="font-size:30px;color:${t.accent};letter-spacing:8px;font-weight:700">${esc(t.kicker)}</div>
<div style="font-size:76px;font-weight:700;line-height:1.3;margin-top:18px">${esc(t.title)}</div>
<div style="font-size:26px;line-height:1.7;margin-top:22px">${esc(t.sub)}</div></div></body>`, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: out });
  await b.close();
  console.log("완성:", out);
})().catch((e) => { console.error("실패:", e.message); process.exit(1); });
