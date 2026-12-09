// 레시피 이미지 생성기 (fal-ai/nano-banana)
// 사용: node week3/recipe-maker/gen-recipe-images.mjs <레시피폴더> [--force] [--only main,step2]
// <레시피폴더>/prompts.json 의 { main, steps[] } 를 읽어 images/main.png, images/stepN.png 를 만든다.
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const TONE =
  "Realistic home-cooking food photograph in a warm, clean Korean home kitchen. " +
  "Soft natural window daylight, appetizing warm colours, shallow-to-moderate depth of field, sharp focus on the food. " +
  "Natural props: wooden table or cutting board, stainless or earthenware pot, everyday Korean tableware. " +
  "No people's faces, no text, no captions, no logos, no watermark.";

const here = dirname(fileURLToPath(import.meta.url));

function falKey() {
  let key = process.env.FAL_KEY;
  const envPath = join(here, "..", "..", "..", ".env");
  if (!key && existsSync(envPath)) {
    const m = readFileSync(envPath, "utf8").match(/^FAL_KEY\s*=\s*"?([^"\r\n]+)"?/m);
    if (m) key = m[1].trim();
  }
  if (!key) throw new Error("FAL_KEY가 없어요 (.env 확인).");
  return key;
}

async function generate(prompt, outPath, aspect) {
  const res = await fetch("https://fal.run/fal-ai/nano-banana", {
    method: "POST",
    headers: { Authorization: `Key ${falKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: `${prompt} ${TONE}`, num_images: 1, aspect_ratio: aspect, output_format: "png" }),
  });
  if (!res.ok) throw new Error(`fal 실패 (${res.status}): ${(await res.text()).slice(0, 200)}`);
  const url = (await res.json()).images?.[0]?.url;
  if (!url) throw new Error("이미지 주소 없음");
  writeFileSync(outPath, Buffer.from(await (await fetch(url)).arrayBuffer()));
}

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--"));
if (!dir) throw new Error("레시피 폴더를 주세요.");
const force = args.includes("--force");
const onlyIdx = args.indexOf("--only");
const only = onlyIdx >= 0 ? args[onlyIdx + 1].split(",") : null;

const root = resolve(dir);
const { main, steps = [] } = JSON.parse(readFileSync(join(root, "prompts.json"), "utf8"));
const imgDir = join(root, "images");
mkdirSync(imgDir, { recursive: true });

const jobs = [["main", main, "4:3"], ...steps.map((p, i) => [`step${i + 1}`, p, "4:3"])];
for (const [name, prompt, aspect] of jobs) {
  if (!prompt || (only && !only.includes(name))) continue;
  const out = join(imgDir, `${name}.png`);
  if (existsSync(out)) {
    if (!force && !only) { console.log(`건너뜀 ${name} (이미 있음)`); continue; }
    let n = 1, old;
    do old = join(imgDir, `${name}_old${n++}.png`); while (existsSync(old));
    renameSync(out, old); // 이전 초안 보존
  }
  console.log(`생성 중 ${name}…`);
  await generate(prompt, out, aspect);
  console.log(`완료 ${out}`);
}
