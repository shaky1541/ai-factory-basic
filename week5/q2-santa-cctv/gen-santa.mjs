// 고양이 산타 캐릭터 그림 1장 (Nano Banana, 약 70원, 키는 저장소 루트 .env 의 FAL_KEY). 사용: node gen-santa.mjs
import { existsSync } from "node:fs";
import { generate } from "../../week2/quest2-2/tone.mjs";
const outPath = "santa-cat.png";
if (existsSync(outPath)) { console.log("santa-cat.png 이 이미 있어요. 덮어쓰지 않아요."); process.exit(); }
const prompt = "Full-body photograph of a real solid blue-grey shorthair cat, like a Korat or Russian Blue, with a short dense silvery sheen coat, a heart-shaped face and large bright amber eyes. The cat is dressed as Santa Claus: a small red velvet Santa hat with white fluffy trim and a white pom-pom, and a short red velvet cape with white fluffy trim tied around its neck, resting on its back. The cat is walking naturally like a normal cat on all four legs, body horizontal, stalking quietly forward with one front paw lifted mid-step, tail raised in a gentle curve. Three-quarter side view, the entire body from ears to paws and tail visible in frame, looking toward the camera.";
const tone = "Photorealistic, natural cat anatomy with exactly four legs and one tail, soft even studio light, plain light warm-grey seamless background, sharp fur detail. The cat is not standing upright and has no human posture or hands. Only one cat, no people, no other objects. No text, no letters, no logos, no watermark.";
await generate({ prompt, tone, aspectRatio: "16:9", outPath });
console.log("완료", outPath);
