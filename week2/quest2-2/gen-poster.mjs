// 메인 포스터 생성: node week2/quest2-2/gen-poster.mjs [접미사]
// 접미사 없이 → images/_drafts/poster-new.png, "b" → images/_drafts/poster-new-b.png
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generate } from "./tone.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const suffix = process.argv[2] ? `-${process.argv[2]}` : "";
const outPath = join(here, "images", "_drafts", `poster-new${suffix}.png`);

const PROMPT =
  "Vertical key-art poster photograph for a Korean office healing-mystery TV drama, composed like a broadcast K-drama main poster but lit like a real production still. " +
  "Foreground, upper-middle of the frame: the protagonist, a Korean office worker in their mid-thirties of ambiguous gender, short neat dark hair, plain grey knit sweater, seen from behind over the shoulder, face turned away and not visible, sitting at a warm-brown wood office desk with an open laptop whose screen is intact and shows a plain white document page, a thick stack of printed thesis draft pages bound with a black clip, and a smartphone lying face-up with a visibly cracked, shattered screen. " +
  "Pinned on the partition beside the desk hangs a plain paper wall calendar showing only an empty grid of blank boxes with no numbers and no month heading, one box circled with red marker, a few torn-off calendar pages lying on the desk, a thin red string loosely tied around the thesis stack, and a small old paper fortune almanac booklet with no readable writing. " +
  "Mid-ground to the left, in the neighbouring cubicle: a friendly gossipy coworker in a beige cardigan with a lanyard ID badge (blank badge), standing behind a tall soft grey frosted glass partition and leaning over its top edge to peek at the protagonist, only her head, shoulders and hands visible above the glass, eyes wide, half-smiling. No other people in the office except these three. " +
  "Background, far end of the office: a very tall figure in a long charcoal coat standing in an open doorway, backlit by bright daylight from the corridor so the figure is a dark silhouette with the face completely hidden in shadow, an ominous mystery. " +
  "The photograph fills the entire frame edge to edge with no borders, no blank bands, no frame. The bottom third of the photograph is calm and uncluttered: the plain front of the wooden desk and its smooth modesty panel in soft focus, with no objects there, leaving quiet space for a title to be added later. " +
  "Quiet, slightly uneasy but warm mood, everyday office reality with a hint of mystery. " +
  "Absolutely no text, letters, numbers or writing anywhere in the image, including on the calendar, papers, laptop screen and badge.";

console.log(`생성 중 → ${outPath}`);
await generate({ prompt: PROMPT, aspectRatio: "2:3", outPath });
console.log("완료");
