// 1차 클레이 그림을 참고로 넣어 교수님 캐릭터만 고쳐요. 실제 사진은 보내지 않아요.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { generate } from "../../../../week2/quest2-2/tone.mjs";
const f = (n) => fileURLToPath(new URL("../" + n, import.meta.url));
const outPath = f("_작업/시안/4차_학사모.png");
if (existsSync(outPath)) { console.log("이미 있어요. 덮어쓰지 않아요."); process.exit(); }
// 2차는 얼굴이 너무 뾰족했고, 3차는 다시 통통해지고 제자 옷까지 바뀌어서, 2차 그림을 바탕으로 얼굴만 고쳤어요.
export const prompt = "Edit this claymation picture. Change ONLY the head of the tall back-left character in the dark blazer and red shirt. His pointed chin, long nose, big white eyes and gritted teeth look wrong. Give him a cute, simple clay face in the same style as the other three characters: a shorter, softly rounded egg-shaped face that is still slim, with a small soft chin, tiny solid black dot eyes, a tiny round button nose, soft rosy cheeks and a simple happy curved smile with no teeth. Keep his swept-up short black hair and his thin round metal glasses. Add a small black graduation cap on top of his hair. Keep his slim body, blazer, red shirt and V sign unchanged. " +
"Keep the other three characters (including the beige half-zip sweater and thumbs up of the back-right one), the table, pizza, mugs, tent, string lights, snow, background and framing exactly the same.";
const tone = "Same soft matte handmade clay stop-motion style. Absolutely no text, no letters, no logos, no watermark.";
await generate({ prompt, tone, aspectRatio: "3:4", outPath, refs: [f("_작업/시안/2차_뾰족.png")] });
console.log("완료");
