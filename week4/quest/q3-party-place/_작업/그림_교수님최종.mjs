// 밑그림.py 가 만든 밑그림에서 교수님에게 안경과 넘긴 머리만 더해요. 실제 사진은 보내지 않아요.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { generate } from "../../../../week2/quest2-2/tone.mjs";
const f = (n) => fileURLToPath(new URL("시안/" + n, import.meta.url));
const outPath = f("5차.png");
if (existsSync(outPath)) { console.log("이미 있어요. 덮어쓰지 않아요."); process.exit(); }
export const prompt = "Make a very small edit to this claymation picture. Only the back-left character in the dark blazer and red shirt changes: add thin round silver wire glasses over his dot eyes, and restyle his fringe into short neat black hair swept up to the side so his forehead shows. Keep his small round face, size, dot eyes, rosy cheeks and smile exactly as they are, no hat. Clean up the faint rectangular patch in the blue sky around his head so the sky is smooth with a few snowflakes, and blend his neck naturally into the shirt collar. " +
"Everything else stays exactly the same: the other three characters, the beige half-zip sweater and fringe of the back-right one, table, pizza, mugs, tent, lights, framing.";
const tone = "Same soft matte handmade clay style. No text, no logos, no watermark.";
await generate({ prompt, tone, aspectRatio: "3:4", outPath, refs: [f("밑그림.png")] });
console.log("완료");
