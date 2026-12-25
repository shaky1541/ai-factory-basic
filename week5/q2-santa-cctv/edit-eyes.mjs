// 고양이 산타의 눈 색만 노란 호박색으로 바꾸기 (Nano Banana edit, 약 70원). 사용: node edit-eyes.mjs
// 새 그림이 나온 뒤에만 이전 그림을 images/_drafts/ 로 옮겨요.
import { existsSync, mkdirSync, renameSync } from "node:fs";
import { generate } from "../../week2/quest2-2/tone.mjs";
const draft = "images/_drafts/santa-cat_v1.png";
if (existsSync(draft)) { console.log("이미 눈 색을 바꿨어요. 다시 만들지 않아요."); process.exit(); }
const prompt = "Edit this photo: change only the colour of the cat's irises from orange-amber to a brighter yellow amber, a clear golden honey-yellow like sunlit yellow amber, not orange, not brown and not green. Keep the black pupils and the natural catchlights.";
const tone = "Keep everything else exactly identical: the same cat, face, grey fur, pose, four legs, tail, Santa hat, cape, background, lighting and framing. Photorealistic. No text, no watermark.";
await generate({ prompt, tone, aspectRatio: "16:9", refs: ["santa-cat.png"], outPath: "santa-cat_new.png" });
mkdirSync("images/_drafts", { recursive: true });
renameSync("santa-cat.png", draft);
renameSync("santa-cat_new.png", "santa-cat.png");
console.log("완료");
