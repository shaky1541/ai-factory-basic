// 오늘저녁.md 완성 요리 그림 (Nano Banana, 키는 저장소 루트 .env 의 FAL_KEY).
// 사용: node gen-dish.mjs        → v1 (처음 그림, 메추리알 있음)
//       node gen-dish.mjs v2     → v2 (v1을 참고 이미지로 넣고 메추리알만 뺌)
// 만든 png는 용량을 줄여 jpg로 저장했어요. 이미 있으면 덮어쓰지 않아요.
import { existsSync } from "node:fs";
import { generate } from "../../../week2/quest2-2/tone.mjs";

const tone = "Realistic Korean home food photography, warm evening kitchen light, cosy winter dinner mood, appetising, natural colours, shallow depth of field on the pot. Absolutely no text, no letters, no logos, no watermark, no people, no hands.";

// v1 (2026-12-21, 1장)
const promptV1 = "Overhead three-quarter view of a big Korean family dinner table set for four. In the centre, a wide shallow pot of bubbling homemade kimchi jjigae (kimchi stew): deep red-orange broth, soft aged napa cabbage kimchi, chunks of pork shoulder, large white tofu cubes, a few peeled boiled quail eggs, a handful of sliced rice cakes, sliced green onion on top, gentle steam rising. Around the pot: four bowls of white rice, four spoons and chopsticks, small side dishes of kimchi and pickles on a warm wooden table.";

// v2 (2026-12-21, 1장): 사용자 요청 「메추리알은 빼 줘」
const promptV2 = "Edit this photo: remove every peeled boiled quail egg from the kimchi stew pot and fill those spots naturally with more napa cabbage kimchi, pork and tofu. Keep everything else exactly the same: the same table, the four rice bowls, side dishes, spoons, chopsticks, camera angle, lighting and colours. No eggs of any kind in the pot.";

const v2 = process.argv[2] === "v2";
const outPath = v2 ? "김치찌개_v2.png" : "김치찌개.png";
const done = v2 ? "김치찌개.jpg" : "김치찌개_v1_메추리알.jpg";
if (existsSync(outPath) || (v2 && existsSync("김치찌개_v2.jpg"))) { console.log(outPath + " 이 이미 있어요. 덮어쓰지 않아요."); process.exit(); }
await generate(v2
  ? { prompt: promptV2, tone, aspectRatio: "4:3", outPath, refs: ["김치찌개_v1_메추리알.jpg"] }
  : { prompt: promptV1, tone, aspectRatio: "4:3", outPath });
console.log("완료", outPath, "(jpg로 줄여서", done, "로 씀)");
