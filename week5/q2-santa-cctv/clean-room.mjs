// 거실 사진 청소하기 (Nano Banana edit, 약 70원). 사용: node clean-room.mjs
// room-src.png(위치 정보를 지운 거실 사진)와 room-clean.png 는 집 안이 보여서 커밋하지 않아요.
import { existsSync } from "node:fs";
import { generate } from "../../week2/quest2-2/tone.mjs";
const outPath = "room-clean.png";
if (existsSync(outPath)) { console.log("room-clean.png 이 이미 있어요. 덮어쓰지 않아요."); process.exit(); }
const prompt = "Edit this photo of a living room: tidy it up so it is clean and completely empty of people. Remove the person lying on the wooden bench sofa and the person sitting at the left edge, and fill in the bench seat and leather sofa behind them. Remove the big black padded coat, the handbags and the white cloth bag in the foreground, the piles of clothes and blankets on the left sofa, the folded bedding on the bench, the laundry on the balcony, the snack bag, the tissue box, the loose cables and power strip on the floor, the small white box on the floor, the clutter on the TV cabinet and the photo frame. Turn the TV off so its screen is plain black with no text or picture. Wipe the low table clean and place one small plate with five fresh whole tangerines on it.";
const tone = "Keep the room itself exactly the same: identical camera position, angle, framing and perspective, the carved wooden bench sofa, the grey leather sofa at the left edge, the low square table on wheels, the grey plastic stool, the wooden TV cabinet, the wall-mounted TV, the vase of flowers on the round side table, the cordless vacuum, windows, blinds, curtain, ceiling lamp, floor mats and wooden floor, all in their original places and sizes. Photorealistic. No people, no animals, no text, no watermark.";
await generate({ prompt, tone, aspectRatio: "4:3", refs: ["room-src.png"], outPath });
console.log("완료", outPath);