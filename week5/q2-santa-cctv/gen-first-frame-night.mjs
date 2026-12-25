// CCTV 첫 장면 (글자 넣기 전) 만들기 (Nano Banana edit, 약 70원). 사용: node gen-first-frame.mjs
// 글자는 add-cctv-text.ps1 이 넣어서 first-frame.png 로 저장해요.
import { existsSync, mkdirSync } from "node:fs";
import { generate } from "../../week2/quest2-2/tone.mjs";
const outPath = "images/_drafts/first-frame_notext_v1.png";
if (existsSync(outPath)) { console.log("이미 있어요. 덮어쓰지 않아요."); process.exit(); }
mkdirSync("images/_drafts", { recursive: true });
const prompt = "The first image is a living room, the second image is a cat dressed as Santa. Turn the first image into a frame from a home security camera in the middle of the night, and place the cat from the second image in it. The cat stands on all four legs on top of the low square table, beside the plate of tangerines, reaching out one front paw to touch a tangerine and looking down at it. It is the same cat: short solid grey coat, Santa hat with a pom-pom, short Santa cape with white trim, yellow amber eyes. It has the real size of an ordinary house cat compared with the table. Night-vision look: dark night outside the windows, all lamps off, nearly black-and-white desaturated infrared image, slight grain, soft vignette, the cat clearly visible, its eyes glowing faint yellow amber. Also tidy the room: remove the black bags on the floor at the bottom, the white cloth and the orange peel plate on the grey sofa, the clothes on the left sofa, the folded blankets on the wooden bench, and the cables on the floor.";
const tone = "Keep the camera position, framing, walls, windows and all furniture of the first image exactly in place. Photorealistic, natural cat anatomy with four legs and one tail, not standing upright. Exactly one cat, no people. No text, no letters, no numbers, no logos, no watermark.";
await generate({ prompt, tone, aspectRatio: "4:3", refs: ["room-clean.png", "santa-cat.png"], outPath });
console.log("완료", outPath);