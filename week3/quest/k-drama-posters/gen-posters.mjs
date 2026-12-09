// 포스터 3종 중 새로 만드는 2종(티저·캐릭터)을 생성해요. 메인 포스터는 week2에서 만든 images/poster.png를 그대로 써요.
// 실행: node week3/quest/k-drama-posters/gen-posters.mjs [teaser|character] [접미사]
// 결과는 images/_drafts/ 에 저장 → 마음에 드는 것을 images/poster-teaser.png, poster-character.png 로 복사해요.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generate } from "./tone.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const mainPoster = join(here, "images", "poster.png");

const COMMON =
  "Use the reference image only to keep the same office set, the same colour tone and the same three characters (the protagonist in a plain grey knit sweater, the gossipy coworker in a beige cardigan with a blank lanyard badge, and the very tall mystery senior in a long charcoal coat whose face is never visible). " +
  "Vertical key-art poster photograph for a Korean office healing-mystery TV drama, lit like a real broadcast production still. " +
  "The photograph fills the entire frame edge to edge, no borders, no frame. The bottom third is calm and uncluttered with quiet space for a title to be added later. " +
  "Absolutely no text, letters, numbers or writing anywhere in the image.";

const POSTERS = {
  teaser:
    "TEASER POSTER, minimal and mysterious: an almost empty open-plan office after hours, rows of empty desks with chairs pushed in, overhead panel lights half off. " +
    "At the far end, a glass office door is open and the very tall figure in a long charcoal coat stands in the doorway, backlit by cold daylight from the corridor, a pure dark silhouette, face completely hidden. " +
    "In the foreground, in soft focus, a single empty desk with a smartphone lying face-up with a cracked, shattered screen and a paper wall calendar pinned beside it with one blank box circled in red marker. " +
    "Lots of negative space, uneasy quiet mood, everyday reality with a hint of mystery. Only one person in the image: the silhouette. ",
  character:
    "CHARACTER POSTER, three people lined up together in the same office, standing in front of soft grey frosted glass partitions, medium-wide shot from the knees up. " +
    "Centre: the protagonist, a Korean office worker in their mid-thirties of ambiguous gender, short neat dark hair, plain grey knit sweater, holding a thick stack of printed thesis pages bound with a black clip against the chest, tired but stubborn half-smile, looking at the camera. " +
    "Left: the friendly gossipy coworker in a beige cardigan with a blank lanyard ID badge, leaning in toward the protagonist with a hand cupped beside the mouth as if whispering a rumour, eyes wide and playful. " +
    "Right and slightly behind: the very tall figure in a long charcoal coat, turned three-quarters away, face hidden in deep shadow by the angle and a raised coat collar, only the jawline in darkness, mysterious. " +
    "Warm, slightly humorous but uneasy ensemble mood. Exactly three people. ",
};

const kind = process.argv[2];
if (!POSTERS[kind]) {
  console.error("사용법: node gen-posters.mjs teaser|character [접미사]");
  process.exit(1);
}
const suffix = process.argv[3] ? `-${process.argv[3]}` : "";
const outPath = join(here, "images", "_drafts", `poster-${kind}${suffix}.png`);
console.log(`생성 중 → ${outPath}`);
await generate({ prompt: POSTERS[kind] + COMMON, aspectRatio: "2:3", outPath, refs: [mainPoster] });
console.log("완료");
