// 그 선배를 같은 사람인 채로 40대로 바꾸기: node gen-younger.mjs poster call back forest
// 원본 그림에서 선배 부분만 잘라 고친 다음, 얼굴만 원본에 다시 붙여요 (다른 부분은 그대로).
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generate } from "./tone.mjs";
const dir = join(dirname(fileURLToPath(import.meta.url)), "images", "_drafts", "younger", "crop");
const prompt = "Edit this photo: make the older man look about 20 years younger while clearly staying the same person, a man of about 45: same square jaw, bushy eyebrows, calm unnerving stare and build, but short black hair with only a little grey at the temples and much smoother skin with light lines. Same clothes, pose, head size and position. Keep everything else in the picture exactly identical.";
await Promise.all(process.argv.slice(2).map(async (n) => {
  await generate({ prompt, aspectRatio: "1:1", refs: [join(dir, `${n}-in.png`)], outPath: join(dir, `${n}-out.png`), tone: "Photographic, no text." });
  console.log("완료", n);
}));
