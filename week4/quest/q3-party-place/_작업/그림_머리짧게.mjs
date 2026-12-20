// 5차 그림에서 교수님 머리만 짧게 다듬어요. (6차는 "crop, flatter"라고 적었더니 바가지머리가 돼서 7차에서 고침)
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { generate } from "../../../../week2/quest2-2/tone.mjs";
const f = (n) => fileURLToPath(new URL("시안/" + n, import.meta.url));
const outPath = f("7차.png");
if (existsSync(outPath)) { console.log("이미 있어요. 덮어쓰지 않아요."); process.exit(); }
export const prompt = "Make a very small edit to this claymation picture. Only trim the hair of the back-left character with glasses, dark blazer and red shirt. Keep the same side-swept style and side parting with textured clay strands, but make it about one third shorter and lower on top: a modern, neat short Korean men's side-part haircut, short tapered sides, soft natural uneven hairline, forehead visible. Not a bowl cut, no straight-cut fringe, not a buzz cut. " +
"Keep his small round face, glasses, smile, size, clothes and V sign exactly the same, and keep the other three characters, their hair and clothes, the table, pizza, mugs, tent, lights, snow, background and framing exactly the same.";
const tone = "Same soft matte handmade clay style. No text, no logos, no watermark.";
await generate({ prompt, tone, aspectRatio: "3:4", outPath, refs: [f("5차.png")] });
console.log("완료");
