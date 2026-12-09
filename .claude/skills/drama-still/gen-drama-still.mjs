// 드라마 실사 스틸 생성기 (fal-ai/nano-banana)
// 톤: week2/quest2-2 에서 사용자가 고른 "평일 저녁 방송 K-드라마" 스틸 톤 (tone.mjs 원문 그대로)
//
// 사용법 (저장소 루트에서):
//   한 장:   node .claude/skills/drama-still/gen-drama-still.mjs --prompt "장면 묘사" --out <경로.png> [--aspect 16:9] [--ref a.png,b.png]
//   여러 장: node .claude/skills/drama-still/gen-drama-still.mjs <폴더> [--only name1,name2] [--force]
//            <폴더>/prompts.json 을 읽어 <폴더>/images/<이름>.png 로 저장
//            prompts.json 형식: { "이름": "장면 묘사" } 또는 { "이름": { "prompt": "...", "aspect": "3:4", "refs": ["a.png"] } }
//
// 이미 있는 파일은 덮어쓰지 않고 같은 폴더의 _drafts/<이름>_oldN.png 로 옮겨 보존해요.
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { dirname, join, resolve, basename, extname } from "node:path";
import { fileURLToPath } from "node:url";

const MODEL = "fal-ai/nano-banana";

export const TONE =
  "Realistic production still from a current Korean weekday-evening TV drama (broadcast K-drama look, not a movie poster look). " +
  "Even, soft, neutral-to-slightly-warm lighting: diffused overhead office panel light mixed with daylight through horizontal blinds, gentle contrast, no harsh shadows, no neon, no heavy teal-orange grade. " +
  "Slightly desaturated natural colours: charcoal and navy suits, white shirts, beige, warm medium-brown wood, soft grey frosted glass. " +
  "Clean modern Korean interiors with frosted glass partitions, potted plants, tidy props. " +
  "Natural Korean faces with real skin texture and light TV makeup, believable everyday expressions pushed to melodrama at the key moment. " +
  "Eye-level medium-wide framing that shows the whole scene and every character clearly, moderate depth of field (background softly readable, not heavy bokeh). " +
  "Photographic, sharp, natural. No text, no captions, no readable signs, no logos, no watermark. All people are fictional.";

const here = dirname(fileURLToPath(import.meta.url));

function falKey() {
  let key = process.env.FAL_KEY;
  const envPath = join(here, "..", "..", "..", ".env"); // 저장소 루트의 .env
  if (!key && existsSync(envPath)) {
    const m = readFileSync(envPath, "utf8").match(/^FAL_KEY\s*=\s*"?([^"\r\n]+)"?/m);
    if (m) key = m[1].trim();
  }
  if (!key) throw new Error("FAL_KEY가 없어요 (.env 확인).");
  return key;
}

function preserve(out) {
  if (!existsSync(out)) return;
  const drafts = join(dirname(out), "_drafts");
  mkdirSync(drafts, { recursive: true });
  const stem = basename(out, extname(out));
  let n = 1, old;
  do old = join(drafts, `${stem}_old${n++}.png`); while (existsSync(old));
  renameSync(out, old);
  console.log(`이전 파일 보존 → ${old}`);
}

export async function generate({ prompt, outPath, aspectRatio = "16:9", refs = [] }) {
  const body = { prompt: `${prompt} ${TONE}`, num_images: 1, aspect_ratio: aspectRatio, output_format: "png" };
  let endpoint = `https://fal.run/${MODEL}`;
  if (refs.length) {
    body.image_urls = refs.map((p) => `data:image/png;base64,${readFileSync(p).toString("base64")}`);
    endpoint += "/edit";
  }
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { Authorization: `Key ${falKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`fal 실패 (${res.status}): ${(await res.text()).slice(0, 200)}`);
  const url = (await res.json()).images?.[0]?.url;
  if (!url) throw new Error("이미지 주소 없음");
  mkdirSync(dirname(outPath), { recursive: true });
  preserve(outPath);
  writeFileSync(outPath, Buffer.from(await (await fetch(url)).arrayBuffer()));
  return outPath;
}

// ── CLI ──
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const list = (v) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : []);

  if (opt("--prompt")) {
    const out = resolve(opt("--out") || "drama-still.png");
    console.log("생성 중…");
    await generate({ prompt: opt("--prompt"), outPath: out, aspectRatio: opt("--aspect") || "16:9", refs: list(opt("--ref")) });
    console.log(`완료 ${out}`);
  } else {
    const flagVals = new Set(["--only", "--aspect"].map(opt));
    const dir = args.find((a) => !a.startsWith("--") && !flagVals.has(a));
    if (!dir) throw new Error("폴더 또는 --prompt 를 주세요.");
    const root = resolve(dir);
    const prompts = JSON.parse(readFileSync(join(root, "prompts.json"), "utf8"));
    const only = list(opt("--only"));
    const force = args.includes("--force");
    for (const [name, v] of Object.entries(prompts)) {
      if (only.length && !only.includes(name)) continue;
      const job = typeof v === "string" ? { prompt: v } : v;
      const out = join(root, "images", `${name}.png`);
      if (existsSync(out) && !force && !only.length) { console.log(`건너뜀 ${name} (이미 있음)`); continue; }
      console.log(`생성 중 ${name}…`);
      await generate({
        prompt: job.prompt,
        outPath: out,
        aspectRatio: job.aspect || opt("--aspect") || "16:9",
        refs: (job.refs || []).map((p) => resolve(root, p)),
      });
      console.log(`완료 ${out}`);
    }
  }
}
