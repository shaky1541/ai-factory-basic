// fal.ai(Nano Banana)로 포스터·캐릭터 이미지를 만들어 images/ 폴더에 저장해요.
// 사용법: 저장소 맨 위 .env 파일에 FAL_KEY=키값 을 넣고
//   node week2/quest/q4-drama-site/gen-images.mjs            (전부 생성)
//   node week2/quest/q4-drama-site/gen-images.mjs poster     (하나만 다시 생성)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const envPath = join(here, "..", "..", "..", ".env");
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
  // 아래 세 장은 포스터(images/poster.png)를 참고 이미지로 넘겨서, 포스터 속 모습 그대로 단독 컷을 뽑아요.
  chiikawa: {
    ratio: "1:1",
    ref: "poster",
    prompt:
      "Using the attached poster as the exact character reference, draw ONLY the white character in the center (Chiikawa) as a solo character portrait. " +
      "Keep its design identical to the poster: same round white head with small round ears, same teary eyes, same 'w' mouth, same blush, same line style and colours, " +
      "same navy business suit with red tie, holding the same cracked smartphone in both paws. " +
      "Full body, centred, plain dark charcoal background with a soft warm spotlight. Remove the other characters, the building and the background. No text.",
  },
  hachiware: {
    ratio: "1:1",
    ref: "poster",
    prompt:
      "Using the attached poster as the exact character reference, draw ONLY the cat character on the left (Hachiware) as a solo character portrait. " +
      "Keep its design identical to the poster: same blue-gray split fur pattern on the head, same pointed gray ears, same cheerful open smile, same blush, same line style and colours, " +
      "same gray knit vest, white shirt, suit and red tie, holding the same thick fortune-telling book. " +
      "Full body, centred, plain dark charcoal background with a soft warm spotlight. Remove the other characters, the building and the background. No text.",
  },
  usagi: {
    ratio: "1:1",
    ref: "poster",
    prompt:
      "Using the attached poster as the exact character reference, draw ONLY the yellow rabbit character on the right (Usagi) as a solo character portrait. " +
      "Keep its design identical to the poster: same pale yellow colour, same long upright ears, same mischievous shouting face, same blush, same line style, " +
      "same white office shirt and black pencil skirt, one fist raised. " +
      "Full body, centred, plain dark charcoal background with a soft warm spotlight. Remove the other characters, the building and the background. No text.",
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
