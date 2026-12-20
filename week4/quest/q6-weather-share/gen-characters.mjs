// 햄스터·토끼·고양이 사진(images/원본사진.jpg)을 양모펠트 인형 캐릭터로 바꿔 맑음·비·눈 그림 3장을 만드는 스크립트
// 실행: node gen-characters.mjs [sunny rain snow]   (키는 저장소 맨 위 .env 의 FAL_KEY, 앱과 Vercel 에는 넣지 않아요)
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const key = readFileSync(join(here, "../../../.env"), "utf8").match(/^FAL_KEY\s*=\s*"?([^"\r\n]+)"?/m)?.[1]?.trim();
if (!key) throw new Error("FAL_KEY가 없어요 (.env 확인)");

const STYLE =
  "Turn the three animals in the reference photo into ORIGINAL needle-felted wool toy characters, keeping their markings and very round chubby bodies: " +
  "on the left the orange-and-white hamster, in the middle the cream-white rabbit with upright ears, on the right the grey-and-white cat. All three about the same size, standing side by side, full bodies visible. " +
  "Handmade stop-motion miniature set, visible wool fibres, small black bead eyes, warm soft light, shallow depth of field. " +
  "Square composition, characters large in the lower two thirds, calm simple sky in the upper third. " +
  "Not based on any existing character or brand. No text, no letters, no logos, no watermark.";

const SCENES = {
  sunny: "Scene: a bright clear day on a small felt hill with tiny felt flowers, a round yellow felt sun in a light blue sky. The hamster stretches its arms up happily, the rabbit wears a tiny straw hat, the cat squints in the sunshine.",
  rain: "Scene: a rainy day on a little felt street with shiny puddles, soft grey-blue sky, glass-bead raindrops hanging on threads. The hamster wears a yellow raincoat, the rabbit holds one big red umbrella over all three, the cat wears green rain boots and looks grumpy about the wet.",
  snow: "Scene: a snowy day on a white wool-covered hill with tiny fir trees, pale lavender-blue sky, fluffy white wool snowflakes falling. The hamster wears a long puffy padded coat, the rabbit wears a red knitted scarf and earmuffs, the cat wears a mustard knitted hat, a tiny snowman beside them.",
};

async function draw(id) {
  const ref = `data:image/jpeg;base64,${readFileSync(join(here, "images/원본사진.jpg")).toString("base64")}`;
  const res = await fetch("https://fal.run/fal-ai/nano-banana/edit", {
    method: "POST",
    headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: `${STYLE} ${SCENES[id]}`, image_urls: [ref], num_images: 1, aspect_ratio: "1:1", output_format: "jpeg" }),
  });
  if (!res.ok) throw new Error(`${id} 실패 (${res.status}): ${(await res.text()).slice(0, 200)}`);
  const img = await fetch((await res.json()).images[0].url);
  const out = join(here, "images", `${id}.jpg`);
  if (existsSync(out)) { // 예전 그림은 지우지 않고 옮겨 둬요
    mkdirSync(join(here, "_drafts"), { recursive: true });
    renameSync(out, join(here, "_drafts", `${id}-${Date.now()}.jpg`));
  }
  writeFileSync(out, Buffer.from(await img.arrayBuffer()));
  console.log("완료", id);
}
const ids = process.argv.slice(2);
await Promise.all((ids.length ? ids : Object.keys(SCENES)).map(draw));
