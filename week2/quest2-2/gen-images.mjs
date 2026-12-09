// fal.ai(Nano Banana)로 실사 K-드라마 포스터·인물 컷을 만들어 images/ 폴더에 저장해요.
// 사용법: 저장소 맨 위 .env 파일에 FAL_KEY=키값 을 넣고
//   node week2/quest2-2/gen-images.mjs            (전부 생성: 포스터 먼저, 인물은 포스터를 참고)
//   node week2/quest2-2/gen-images.mjs poster     (하나만 다시 생성)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const envPath = join(here, "..", "..", ".env");
let key = process.env.FAL_KEY;
if (!key && existsSync(envPath)) {
  const m = readFileSync(envPath, "utf8").match(/^FAL_KEY\s*=\s*"?([^"\r\n]+)"?/m);
  if (m) key = m[1].trim();
}
if (!key) {
  console.error("FAL_KEY가 없어요. 저장소 맨 위 .env 파일에 FAL_KEY=키값 을 넣어 주세요.");
  process.exit(1);
}

const LOOK =
  "Photorealistic Korean TV drama key art, shot on cinema camera, 35mm, shallow depth of field, " +
  "moody teal-and-amber colour grade, soft film grain, cinematic lighting. Fictional people only. ";

const jobs = {
  poster: {
    ratio: "2:3",
    prompt:
      LOOK +
      "Vertical streaming-series poster for an office healing mystery drama about a bad-luck year. " +
      "Foreground: a Korean office worker in their mid-thirties seen from behind and slightly in profile, sitting at a small desk at night, " +
      "lit only by a warm desk lamp and the glow of a laptop showing a blank document; a cracked smartphone lies on the desk; " +
      "a wall calendar beside the desk has March circled in red. Winter wind shakes the window, frost on the glass. " +
      "Background, reflected and towering in the dark window like a memory: a city office building at night, an empty treadmill under a spotlight, " +
      "and the tall backlit silhouette of a senior coworker in a long coat standing in an office doorway, face completely hidden in shadow. " +
      "Storm clouds gathering over the skyline, a few raindrops on the glass. Deep black and navy palette with a single red accent. " +
      "Leave the bottom third dark and empty for a title. No text, no letters, no logos, no watermark.",
  },
  // 아래 인물 컷은 포스터(images/poster.png)를 참고 이미지로 넘겨서 같은 분위기·같은 인물로 뽑아요.
  hero: {
    ratio: "1:1",
    ref: "poster",
    prompt:
      "Using the attached poster as the exact reference for the person, outfit, lighting and colour grade, " +
      "make a single photorealistic character still of the same office worker at the same night desk: " +
      "three-quarter back view, face turned slightly toward the laptop but mostly hidden, one hand clenched into a determined fist on the desk, " +
      "warm desk lamp light, cracked phone beside the laptop, calendar with March circled in red. Square framing, dark background. No text.",
  },
  senior: {
    ratio: "1:1",
    ref: "poster",
    prompt:
      "Using the attached poster as the exact reference for the senior coworker silhouette and colour grade, " +
      "make a single photorealistic character still of that same tall figure in a long dark coat standing in a dim office doorway, " +
      "strongly backlit so the face is completely in shadow, an empty desk with a cardboard box in the foreground, cold blue light. " +
      "Ominous and mysterious. Square framing. No text.",
  },
  coworker: {
    ratio: "1:1",
    ref: "poster",
    prompt:
      "Using the attached poster for the colour grade, lighting style and office setting, " +
      "make a single photorealistic character still of a friendly Korean office worker in their late twenties in a cardigan and lanyard ID badge, " +
      "leaning over an office partition with a hand half-covering the mouth as if sharing juicy gossip, eyebrows raised, " +
      "soft afternoon window light in a modern Seoul office. Square framing. No text.",
  },
  samjae: {
    ratio: "1:1",
    ref: "poster",
    prompt:
      "Using the attached poster for the colour grade and mood, make a photorealistic dramatic still life on a dark wooden desk: " +
      "an old Korean fortune-telling almanac lying open, a cracked smartphone, a torn calendar page from 2026 and one from 2027, " +
      "a single red string, lit by one hard spotlight with thin smoke curling in the dark, as if an invisible villain is present. " +
      "Square framing. No readable text.",
  },
};

const only = process.argv.slice(2);
const outDir = join(here, "images");
mkdirSync(outDir, { recursive: true });

for (const [name, job] of Object.entries(jobs)) {
  if (only.length && !only.includes(name)) continue;
  process.stdout.write(`${name} 생성 중... `);
  const body = { prompt: job.prompt, num_images: 1, aspect_ratio: job.ratio, output_format: "png" };
  let endpoint = "https://fal.run/fal-ai/nano-banana";
  if (job.ref) {
    // 참고 이미지가 있으면 편집(edit) 모드로 보내요.
    const refPng = readFileSync(join(outDir, `${job.ref}.png`)).toString("base64");
    body.image_urls = [`data:image/png;base64,${refPng}`];
    endpoint += "/edit";
  }
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    console.error(`실패 (${res.status}): ${(await res.text()).slice(0, 300)}`);
    continue;
  }
  const data = await res.json();
  const url = data.images?.[0]?.url;
  if (!url) { console.error("이미지 주소가 없어요:", JSON.stringify(data).slice(0, 300)); continue; }
  const img = Buffer.from(await (await fetch(url)).arrayBuffer());
  writeFileSync(join(outDir, `${name}.png`), img);
  console.log(`완료 → images/${name}.png`);
}
