// 1장 배경 그림 1장 (Nano Banana, 키는 저장소 루트 .env 의 FAL_KEY). 사용: node gen-cover.mjs
import { existsSync } from "node:fs";
import { generate } from "../../../week2/quest2-2/tone.mjs";
const outPath = "표지배경.png";
if (existsSync(outPath)) { console.log(outPath + " 이 이미 있어요. 덮어쓰지 않아요."); process.exit(); }
const prompt = "Handmade clay stop-motion miniature scene. In the lower half of the frame, a chubby cream-and-ginger clay cat with big round guilty eyes peeks over the edge of a wooden table, both front paws on the table edge, staring at a half-eaten strawberry whipped-cream Christmas cake that sits inside an open plain white paper cake box. One slice is missing, a few crumbs on the table, one strawberry has rolled away. The entire upper half of the frame is an empty, plain, smooth warm cream-coloured wall with nothing on it.";
const tone = "Soft warm window light, warm cream, butter and strawberry-red palette, visible fingerprints in the clay, cosy and funny, shallow depth of field, vertical composition with a large clean empty area at the top. Absolutely no text, no letters, no numbers, no logos, no watermark, no people.";
await generate({ prompt, tone, aspectRatio: "4:5", outPath });
console.log("완료", outPath);
