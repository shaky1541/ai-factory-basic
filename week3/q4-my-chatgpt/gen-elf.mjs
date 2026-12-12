// 엘프 점성술사 '리리엘' 캐릭터 그림 만들기 (fal.ai nano-banana)
// 실행: node gen-elf.mjs  → images/liriel.png
import { generate } from "../q1-drama-posters/tone.mjs";

export const PROMPT =
  "Original anime-style character illustration, Japanese anime key visual look, clean cel shading with soft glow. " +
  "A gentle young elf astrologer girl with long silver-lavender hair, long pointed elf ears, violet eyes with tiny star highlights, warm mysterious smile. " +
  "She wears a deep navy hooded robe embroidered with gold constellation lines and small crescent moon earrings, holding a glowing crystal star orb. " +
  "Upper-body portrait, centered, facing the viewer. Background: deep midnight indigo night sky full of tiny stars and faint golden zodiac circle. " +
  "Square composition, high detail, no text, no letters, no watermark.";

await generate({ prompt: PROMPT, tone: "", aspectRatio: "1:1", outPath: "images/liriel.png" });
console.log("완성: images/liriel.png");
