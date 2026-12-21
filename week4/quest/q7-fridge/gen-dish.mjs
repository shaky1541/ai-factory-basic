// 오늘저녁.md 완성 요리 그림 1장 (Nano Banana, 키는 저장소 루트 .env 의 FAL_KEY). 사용: node gen-dish.mjs
import { existsSync } from "node:fs";
import { generate } from "../../../week2/quest2-2/tone.mjs";
const outPath = "김치찌개.png";
// 만든 png는 용량을 줄여 김치찌개.jpg로 저장했어요.
if (existsSync(outPath) || existsSync("김치찌개.jpg")) { console.log(outPath + " 이 이미 있어요. 덮어쓰지 않아요."); process.exit(); }
const prompt = "Overhead three-quarter view of a big Korean family dinner table set for four. In the centre, a wide shallow pot of bubbling homemade kimchi jjigae (kimchi stew): deep red-orange broth, soft aged napa cabbage kimchi, chunks of pork shoulder, large white tofu cubes, a few peeled boiled quail eggs, a handful of sliced rice cakes, sliced green onion on top, gentle steam rising. Around the pot: four bowls of white rice, four spoons and chopsticks, small side dishes of kimchi and pickles on a warm wooden table.";
const tone = "Realistic Korean home food photography, warm evening kitchen light, cosy winter dinner mood, appetising, natural colours, shallow depth of field on the pot. Absolutely no text, no letters, no logos, no watermark, no people, no hands.";
await generate({ prompt, tone, aspectRatio: "4:3", outPath });
console.log("완료", outPath);
