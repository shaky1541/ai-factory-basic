// 거실 2차 청소: 1차에서 남은 짐 치우기 (Nano Banana edit, 약 70원). 사용: node clean-room2.mjs
import { existsSync, mkdirSync, renameSync } from "node:fs";
import { generate } from "../../week2/quest2-2/tone.mjs";
const draft = "images/_drafts/room-clean_v1.png";
if (existsSync(draft)) { console.log("이미 2차 청소를 했어요."); process.exit(); }
const prompt = "Remove the large black padded coat in the foreground completely, together with the black handbags and the white cloth beside it. In their place show the bare wooden floor and the full light grey patterned floor mat. Also remove all clothes and cushions from the grey leather sofa on the left, the orange peel plate on its armrest, the folded blankets and pillow on the wooden bench sofa, the cables and metal frame on the floor, the green tissue box, the grey box on the low table and the small white box on the floor. Make the carved back of the wooden bench plain brown wood with no patterned oval. Switch the TV off: a plain solid black screen with no picture, no letters and no logo. Remove the photo frame and small clutter from the TV cabinet.";
const tone = "The result is a neat, freshly cleaned, empty living room. Keep the same camera angle, framing, furniture positions, windows, blinds, ceiling lamp, stool, vacuum cleaner, flower vase and the plate of tangerines on the low table. Photorealistic. No people, no animals, no text.";
await generate({ prompt, tone, aspectRatio: "4:3", refs: ["room-clean.png"], outPath: "room-clean_new.png" });
mkdirSync("images/_drafts", { recursive: true });
renameSync("room-clean.png", draft);
renameSync("room-clean_new.png", "room-clean.png");
console.log("완료");
