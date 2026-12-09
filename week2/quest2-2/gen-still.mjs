// 막장드라마 스틸 컷을 fal.ai로 만들어 images/ 폴더에 저장해요.
// 참고 사진(references/)은 실제 배우가 나오는 방송 스틸이라 모델에 넘기지 않고, 톤만 글로 옮겼어요.
// 최종본(images/still-makjang.jpg)은 Seedream 4로 만들었어요.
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
if (!key) { console.error("FAL_KEY가 없어요 (.env 확인)."); process.exit(1); }

// 참고 사진에서 옮긴 톤: 최근 한국 방송 드라마 공식 스틸
const TONE =
  "Official press still from a recent high-budget Korean TV drama, 16:9 frame, photographed by a unit still photographer on a full-frame camera, 85mm lens, medium shot at eye level, " +
  "soft warm natural afternoon daylight through large windows (no harsh fluorescent light), clean bright interior with plants and warm wood, gentle warm highlights, shallow depth of field with creamy bokeh, " +
  "natural flawless Korean skin tones, muted palette of black, white, beige and warm wood, subtle film-like softness, high detail, sharp focus on faces. " +
  "Not an illustration, not CGI, no text, no watermark, no subtitles. All people are fictional.";

const SCENE =
  "Makjang melodrama climax inside a modern Seoul office meeting room with glass partitions and a long wooden table covered in documents and coffee mugs. " +
  "A sharp woman in her thirties with a sleek black bob and a tailored black blazer has just stood up and thrown a full glass of water across the table; " +
  "a clear realistic sheet of water is splashing directly into the face of a seated man in his forties in an expensive navy suit, who flinches with eyes squeezed shut, hair and face dripping wet. " +
  "On the right, a young office worker in her late twenties with a short boyish haircut, a white shirt and a black suit jacket, " +
  "stands frozen holding a stack of papers to her chest, mouth open in shock. " +
  "A coffee cup is tipping over on the table, papers flying. Intense, slightly over-the-top emotions, classic K-drama 'water splash' moment, captured at the peak of action.";

const prompt = `${SCENE} ${TONE}`;
const ALL = {
  seedream: { id: "fal-ai/bytedance/seedream/v4/text-to-image", body: { prompt, image_size: { width: 2560, height: 1440 }, num_images: 1 } },
  nano: { id: "fal-ai/nano-banana", body: { prompt, aspect_ratio: "16:9", num_images: 1, output_format: "png" } },
  flux: { id: "fal-ai/flux-pro/v1.1-ultra", body: { prompt, aspect_ratio: "16:9", num_images: 1, output_format: "png", safety_tolerance: "2" } },
};

// 사용법: node gen-still.mjs [이름] [모델: seedream | nano | flux]  (모델을 빼면 seedream부터 차례로 시도)
const name = process.argv[2] || "still-makjang";
const pick = process.argv[3];
const models = pick ? [ALL[pick]] : [ALL.seedream, ALL.nano, ALL.flux];
const outDir = join(here, "images");
mkdirSync(outDir, { recursive: true });

for (const m of models) {
  process.stdout.write(`${m.id} 로 생성 중... `);
  const res = await fetch(`https://fal.run/${m.id}`, {
    method: "POST",
    headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(m.body),
  });
  if (!res.ok) { console.error(`실패 (${res.status}): ${(await res.text()).slice(0, 200)}`); continue; }
  const data = await res.json();
  const url = data.images?.[0]?.url;
  if (!url) { console.error("이미지 주소 없음:", JSON.stringify(data).slice(0, 200)); continue; }
  const img = Buffer.from(await (await fetch(url)).arrayBuffer());
  const ext = (data.images[0].content_type || "image/png").includes("jpeg") ? "jpg" : "png";
  writeFileSync(join(outDir, `${name}.${ext}`), img);
  console.log(`완료 → images/${name}.${ext}`);
  break;
}
