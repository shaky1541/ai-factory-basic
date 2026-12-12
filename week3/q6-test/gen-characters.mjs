// 결과 캐릭터 6장을 같은 그림체(동글동글 스티커풍 지하철 빌런)로 만드는 스크립트
// 실행: node week3/q6-test/gen-characters.mjs [id ...]   (id를 주면 그것만 다시 그려요)
// 모델: fal-ai/nano-banana, 키는 저장소 맨 위 .env 의 FAL_KEY
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const envPath = join(here, "..", "..", ".env");
const key = process.env.FAL_KEY || readFileSync(envPath, "utf8").match(/^FAL_KEY\s*=\s*"?([^"\r\n]+)"?/m)?.[1]?.trim();
if (!key) throw new Error("FAL_KEY가 없어요 (.env 확인)");

// 모든 그림에 똑같이 붙는 그림체 설명
export const STYLE =
  "Original cute character illustration in a chunky die-cut sticker style: thick dark brown outlines, flat bright colours with soft simple shading, white sticker border around the character. " +
  "The character is an ORIGINAL chibi Korean young adult commuter (human, not an animal), big round head, tiny body, very expressive funny face. " +
  "Setting hinted simply: a clean Seoul subway car interior in pale grey with a green seat and a yellow hand strap, drawn flat and minimal behind the character. " +
  "Square composition, character centered and large, full body. No text, no letters, no station signs, no logos, no watermark. Not based on any existing character.";

export const CHARACTERS = {
  show: "A loud show-off commuter laughing with mouth wide open while holding a phone in video-call mode at arm's length, other hand doing a big gesture, little sound-wave lines and sparkles around.",
  shy: "A young woman, shy attention-seeker commuter with a short bob haircut, doing a tiny secret dance (small hip sway, one foot tapping, hands doing a little wave at chest height) while peeking sideways out of the corner of the eyes, one earbud with tiny music notes leaking out, cheeks blushing, many cute keychains dangling from a small bag, hoping someone notices.",
  slow: "A super relaxed slow commuter rummaging deep inside a tote bag for a transit card with a calm sleepy-happy smile, a little snail beside the feet, small sweat drops floating behind from impatient people offscreen.",
  sleepy: "A young woman dozing commuter with a long ponytail and a knit beanie, sitting on the green subway seat, head tilting sideways as if about to lean on a shoulder, mouth slightly open with a tiny drool bubble, floating Z letters replaced by small cloud shapes.",
  wall: "A young woman, stubborn commuter with long straight hair and a long padded coat, standing firmly right in front of the subway doors with arms crossed, big noise-cancelling headphones, eyes closed in total indifference, a faint glowing force-field bubble around them.",
  backpack: "A commuter wearing an enormous overstuffed backpack shaped like a turtle shell, with a laptop, umbrella, tumbler and charger cable poking out, turning around clueless while the backpack swings, motion lines.",
};

async function draw(id) {
  const prompt = `${CHARACTERS[id]} ${STYLE}`;
  const res = await fetch("https://fal.run/fal-ai/nano-banana", {
    method: "POST",
    headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, num_images: 1, aspect_ratio: "1:1", output_format: "png" }),
  });
  if (!res.ok) throw new Error(`${id} 실패 (${res.status}): ${(await res.text()).slice(0, 200)}`);
  const url = (await res.json()).images?.[0]?.url;
  const out = join(here, "images", `${id}.png`);
  // 예전 그림은 지우지 않고 _drafts 로 옮겨 둬요
  if (existsSync(out)) {
    mkdirSync(join(here, "images", "_drafts"), { recursive: true });
    renameSync(out, join(here, "images", "_drafts", `${id}-${Date.now()}.png`));
  }
  writeFileSync(out, Buffer.from(await (await fetch(url)).arrayBuffer()));
  console.log("완료", id);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CHARACTERS);
  await Promise.all(ids.map(draw));
}
