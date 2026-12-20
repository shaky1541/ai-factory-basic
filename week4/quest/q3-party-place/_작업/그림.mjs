// 초대장 배경 1장 (Nano Banana). 사진은 보내지 않고 특징만 글로 적어요. 이미 있으면 다시 만들지 않아요.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { generate } from "../../../../week2/quest2-2/tone.mjs";
const outPath = fileURLToPath(new URL("../초대장_배경.png", import.meta.url));
if (existsSync(outPath)) { console.log("이미 있어요. 덮어쓰지 않아요."); process.exit(); }
export const prompt = "Exactly four cute handmade clay characters, all adults, sitting together around a small wooden table at a cosy outdoor street-food tent on a snowy winter night, facing the viewer. " +
"Back left, the star of the scene and slightly larger: a lovable chubby-cheeked professor with short neat black hair, round black glasses, a dusty pink T-shirt, a warm smile, a V sign, and a tiny graduation cap. " +
"Back right: a young man with tousled black hair with a fringe, a beige half-zip sweater, giving a thumbs up. " +
"Front left: a character with wavy black shoulder-length hair, a black vest over a black and white striped long-sleeve top, cheerfully reaching a big V sign toward the viewer. " +
"Front right: a young woman with long straight dark hair with bangs, a cream white puffer jacket, a bright smile and a V sign. " +
"On the table: a flatbread pizza and mugs of hot cocoa. String lights, gentle snowfall. The four characters and the table fill only the lower 60 percent of the picture; the upper 40 percent is a calm, empty deep-blue night sky with sparse snowflakes.";
const tone = "Charming stop-motion claymation style, soft matte modelling clay with visible fingerprints, big heads and small bodies, simple dot eyes, rosy cheeks, warm lantern light against cobalt blue night. Clearly clay figures, not realistic people. Absolutely no text, no letters, no numbers, no signs, no logos, no watermark.";
await generate({ prompt, tone, aspectRatio: "3:4", outPath });
console.log("완료");
