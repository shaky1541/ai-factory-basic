// fal.ai(Nano Banana)로 포스터·캐릭터 이미지를 만들어 images/ 폴더에 저장해요.
// 사용법: 저장소 맨 위 .env 파일에 FAL_KEY=키값 을 넣고
//   node week-2/q4-drama-site/gen-images.mjs            (전부 생성)
//   node week-2/q4-drama-site/gen-images.mjs poster     (하나만 다시 생성)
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

const STYLE =
  "fan-art parody in the soft pastel hand-drawn style of the Japanese manga Chiikawa by Nagano: " +
  "tiny round chibi creatures with simple dot eyes, rosy cheeks, thin wobbly outlines. ";

const jobs = {
  poster: {
    ratio: "2:3",
    prompt:
      STYLE +
      "Cinematic animated movie poster composition, office-worker version of an adventure film poster. " +
      "Draw the three characters faithfully on-model, exactly as they look in the original Chiikawa manga and anime: " +
      "tiny, about two heads tall, very large round head and a small soft body, short stubby arms and legs, no fingers, " +
      "thin dark-brown slightly wobbly outline, tiny black bead eyes with one white highlight, small soft pink oval blush with three short diagonal lines on each cheek. " +
      "Center: Chiikawa — pure white, round mochi-like head with two small round ears on top like a little bear or hamster, small 'w'-shaped mouth, " +
      "worried teary eyebrows, wearing a tiny navy business suit and red tie, holding a cracked smartphone in both paws, looking up nervously. " +
      "Left: Hachiware — a white cat whose top of the head is blue-gray with a sharp upside-down V parting in the middle of the forehead (the gray 'hachiware' split pattern, white below), " +
      "two pointed blue-gray cat ears, big cheerful open smile, wearing a gray knit vest over a white shirt with a suit jacket and tie, holding a thick fortune-telling book. " +
      "Right: Usagi — pale cream-yellow rabbit with two long straight upright ears, round head, small dot eyes, wide open shouting mouth with a mischievous wild expression, " +
      "wearing a white office shirt and a black pencil skirt, one stubby fist raised high. " +
      "Keep the same proportions and simple flat soft colouring as the original characters; do not make them realistic, do not add noses, do not change their head shapes. " +
      "Behind them a huge glowing office tower at night with hundreds of lit windows, a treadmill, falling calendar pages showing 2026 and 2027, " +
      "and a giant shadowy silhouette of a scary senior coworker looming over the skyline. " +
      "Dark moody navy and black palette with warm golden window light and a red accent glow, dramatic rim light, film grain. " +
      "Leave empty dark space at the bottom third for a title. No text, no letters, no logos.",
  },
  chiikawa: {
    ratio: "1:1",
    prompt:
      STYLE +
      "Character portrait: Chiikawa, a small white hamster-like creature, wearing a neat tiny navy business suit with a red tie and an employee ID badge, " +
      "teary but determined eyes, clutching a thick paper stack. Plain dark charcoal background with soft spotlight. No text.",
  },
  hachiware: {
    ratio: "1:1",
    prompt:
      STYLE +
      "Character portrait: Hachiware, a white cat with a blue-gray split cap of fur on the head, cheerful open-mouth smile, " +
      "wearing a gray knit vest over a white shirt with a business suit jacket and tie, holding a calendar with March circled in red. " +
      "Plain dark charcoal background with soft spotlight. No text.",
  },
  usagi: {
    ratio: "1:1",
    prompt:
      STYLE +
      "Character portrait: Usagi, a cream-yellow rabbit with long upright ears and a wild energetic expression, " +
      "wearing a crisp white office shirt with rolled sleeves and a black pencil skirt, one fist punched into the air. " +
      "Plain dark charcoal background with soft spotlight. No text.",
  },
};

const only = process.argv.slice(2);
const outDir = join(here, "images");
mkdirSync(outDir, { recursive: true });

for (const [name, job] of Object.entries(jobs)) {
  if (only.length && !only.includes(name)) continue;
  process.stdout.write(`${name} 생성 중... `);
  const res = await fetch("https://fal.run/fal-ai/nano-banana", {
    method: "POST",
    headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: job.prompt, num_images: 1, aspect_ratio: job.ratio, output_format: "png" }),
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
