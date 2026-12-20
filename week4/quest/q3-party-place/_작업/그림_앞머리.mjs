// 밑그림(오른쪽 남자와 같은 머리)에서 안경만 더하고 앞머리를 조금 짧게 해요.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { generate } from "../../../../week2/quest2-2/tone.mjs";
const f = (n) => fileURLToPath(new URL("시안/" + n, import.meta.url));
const outPath = f("9차.png");
if (existsSync(outPath)) { console.log("이미 있어요. 덮어쓰지 않아요."); process.exit(); }
export const prompt = "Make a very small edit to this claymation picture. Only the back-left character in the dark blazer and red shirt changes: add thin round silver wire glasses over his dot eyes, and trim his hair a little. Keep the same natural, piecey, forward-falling choppy fringe hairstyle as the back-right character, with separate uneven pointed strands, but shorter: the fringe strands end well above his eyebrows with some forehead showing between them, and the sides are short above the ears. Not a bowl cut, not swept back. " +
"Keep his small round face, size, dot eyes, rosy cheeks and smile exactly as they are. Clean up the faint rectangular patch in the blue sky around his head so the sky is smooth, and blend his neck naturally into the shirt collar. Everything else stays exactly the same: the other three characters, table, pizza, mugs, tent, lights, framing.";
const tone = "Same soft matte handmade clay style. No text, no logos, no watermark.";
await generate({ prompt, tone, aspectRatio: "3:4", outPath, refs: [f("밑그림.png")] });
console.log("완료");
