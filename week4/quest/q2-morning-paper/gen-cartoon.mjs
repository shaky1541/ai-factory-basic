// 오늘의 만평 1장 (Nano Banana, 키는 저장소 루트 .env 의 FAL_KEY). 사용: node gen-cartoon.mjs
import { existsSync } from "node:fs";
import { generate } from "../../../week2/quest2-2/tone.mjs";
const outPath = "만평.png";
if (existsSync(outPath)) { console.log("만평.png 이 이미 있어요. 덮어쓰지 않아요."); process.exit(); }
export const prompt = "A funny single-panel newspaper weather cartoon about a freezing, cloudy winter Sunday in Seoul. In the sky, a lazy cartoon sun with a sleepy grumpy face lies in bed, tucked under a huge thick grey cloud like a duvet, refusing to get up, one arm slapping a ringing alarm clock. Below, on a small hill, a tall slim observation tower (like a hilltop city tower) is alive, with a cartoon face, wearing an enormous long black puffer coat, a red knitted scarf and a bobble hat, shivering hard with chattering teeth and an icicle hanging from its nose. At the foot of the hill, a line of chubby cats bundled so thickly in puffer coats that they are perfectly round waddle along like penguins; one has fallen over and is rolling down the hill like a ball while another hugs a steaming roasted sweet potato.";
const tone = "Old-fashioned pen-and-ink newspaper cartoon, bold black ink outlines, cross-hatching, off-white paper background, only two muted spot colours (scarf red and slate blue). Animals only, no humans. Absolutely no text, no letters, no numbers, no signs, no speech bubbles, no logos, no watermark.";
await generate({ prompt, tone, aspectRatio: "4:3", outPath });
console.log("완료", outPath);
