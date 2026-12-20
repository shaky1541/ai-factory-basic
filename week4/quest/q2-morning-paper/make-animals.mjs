// 고양이·토끼·햄스터 사진 1장을 만들고(Nano Banana) 배경을 지운 뒤(BiRefNet) 세 장의 누끼로 나눠요.
// 사용: node make-animals.mjs   (키는 저장소 루트 .env 의 FAL_KEY)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { generate, falKey } from "../../../week2/quest2-2/tone.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.APPDATA + "/npm/node_modules/playwright");
const raw = "_drafts/동물_원본.png", cut = "_drafts/동물_누끼.png";
const prompt = "Studio photograph of three adorable, very chubby, round real animals sitting side by side in a row, facing the camera, full bodies visible including feet: on the left a fluffy white-and-grey munchkin cat, in the middle a plump cream-white rabbit with upright ears, on the right a round golden-and-white hamster holding its tiny paws together, scaled up to nearly the same size as the others. Very wide empty gaps between the animals; they do not touch or overlap, and their tails and ears stay clear of each other.";
const tone = "Real animal photography, sharp detailed fur, soft even studio light, plain flat medium-blue seamless background, no shadows, no props, no clothes, no text, no watermark.";
if (!existsSync(raw)) await generate({ prompt, tone, aspectRatio: "16:9", outPath: raw });
if (!existsSync(cut)) {
  const res = await fetch("https://fal.run/fal-ai/birefnet", { method: "POST", headers: { Authorization: `Key ${falKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ image_url: `data:image/png;base64,${readFileSync(raw).toString("base64")}`, output_format: "png", refine_foreground: true }) });
  if (!res.ok) throw new Error(`배경 지우기 실패 (${res.status}): ${(await res.text()).slice(0, 200)}`);
  writeFileSync(cut, Buffer.from(await (await fetch((await res.json()).image.url)).arrayBuffer()));
}
const b = await chromium.launch(), p = await b.newPage();
const parts = await p.evaluate(async (src) => {
  const im = new Image(); im.src = src; await im.decode();
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
  const g = c.getContext("2d"); g.drawImage(im, 0, 0);
  const px = g.getImageData(0, 0, c.width, c.height), d = px.data;
  for (let i = 3; i < d.length; i += 4) d[i] = Math.max(0, Math.min(255, (d[i] - 150) * 2.6)); // 가장자리에 남은 배경색 깎기
  g.putImageData(px, 0, 0);
  const a = (x, y) => d[(y * c.width + x) * 4 + 3] > 24;
  const runs = []; let s = -1;
  for (let x = 0; x <= c.width; x++) { let n = 0; if (x < c.width) for (let y = 0; y < c.height; y++) n += a(x, y);
    if (n > 2 && s < 0) s = x; if (n <= 2 && s >= 0) { if (x - s > 80) runs.push([s, x]); s = -1; } }
  return runs.map(([l, r]) => { let t = c.height, m = 0; for (let y = 0; y < c.height; y++) for (let x = l; x < r; x++) if (a(x, y)) { t = Math.min(t, y); m = Math.max(m, y); }
    const o = document.createElement("canvas"); o.width = r - l; o.height = m - t + 1; o.getContext("2d").drawImage(c, l, t, o.width, o.height, 0, 0, o.width, o.height);
    return [o.width, o.height, o.toDataURL().split(",")[1]]; });
}, `data:image/png;base64,${readFileSync(cut).toString("base64")}`);
await b.close();
if (parts.length !== 3) throw new Error(`세 마리로 나뉘지 않았어요: ${parts.length}조각`);
["고양이", "토끼", "햄스터"].forEach((n, i) => { writeFileSync(`누끼-${n}.png`, Buffer.from(parts[i][2], "base64")); console.log(n, parts[i][0], parts[i][1]); });
