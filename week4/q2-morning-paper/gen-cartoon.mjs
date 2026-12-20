// 오늘의 만평 1장 (Nano Banana, 키는 저장소 루트 .env 의 FAL_KEY). 사용: node gen-cartoon.mjs
import { existsSync } from "node:fs";
import { generate } from "../../week2/quest2-2/tone.mjs";
const outPath = "만평.png";
if (existsSync(outPath)) { console.log("만평.png 이 이미 있어요. 덮어쓰지 않아요."); process.exit(); }
export const prompt = "A funny single-panel newspaper editorial cartoon. Left two thirds: an absurdly long winding queue of exhausted cartoon cats in winter scarves, some asleep standing, one with a tent and camping chair, one grown a long white beard from waiting, all queueing toward a fancy department-store dessert counter where one huge strawberry cream meringue roll sits on a velvet throne wearing a crown. Right third: a small convenience store doorway where a single relaxed chubby cat in slippers happily takes a big crunchy bite of a small pistachio-green cream meringue roll, crumbs flying, while the nearest cats in the queue stare at him with jaws dropped.";
const tone = "Old-fashioned pen-and-ink newspaper cartoon, bold black ink outlines, cross-hatching, off-white paper background, only two muted spot colours (strawberry red and pistachio green). Animals only, no humans. Absolutely no text, no letters, no numbers, no signs, no speech bubbles, no logos, no watermark.";
await generate({ prompt, tone, aspectRatio: "4:3", outPath });
console.log("완료", outPath);
