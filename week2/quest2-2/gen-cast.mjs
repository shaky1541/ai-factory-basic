// quest2-2 등장인물 카드 4장 (1:1) — tone.mjs의 TONE을 붙여 Nano Banana로 생성.
// 실행(저장소 루트에서): node week2/quest2-2/gen-cast.mjs [hero senior coworker samjae]
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generate } from "./tone.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "images", "_drafts", "cast-new");
mkdirSync(outDir, { recursive: true });

// 네 장이 같은 사무실 세트처럼 보이도록 공통 세트 묘사
const SET =
  "Same office set for every card: an open-plan modern Seoul office with soft grey frosted glass partitions, warm medium-brown wood desks, white horizontal blinds on large windows, a few potted plants, neutral beige walls. " +
  "Square 1:1 character-card composition, subject centred with comfortable margin on all sides so it survives a centre crop.";

const CARDS = {
  hero:
    "Character card of the protagonist, a Korean office worker and part-time graduate student in their mid-thirties, gender deliberately ambiguous: short neat dark hair, loose plain navy knit sweater, seen from directly behind, slightly to one side, head turned away from the camera toward the laptop so the face is completely hidden (only the back of the head and neck, no profile, no nose, no eye visible). " +
    "They sit at a wood office desk with an open laptop, a thick stack of a printed thesis draft with sticky notes, and a smartphone with a cracked screen lying face up. Beyond the desk, on the frosted glass partition, hangs a small paper wall calendar slightly out of focus, with one date block circled in red marker; its printed numbers are tiny and blurred, nothing readable. " +
    "Their right hand rests on the desk clenched in a firm determined fist. Quiet resolve, late-afternoon office. Camera placed behind the chair looking over the shoulder from behind. Full-bleed photograph edge to edge, no white border, no frame.",
  senior:
    "Character card of a mysterious senior colleague: a tall figure in a long charcoal wool coat standing still in the open glass doorway of the office, strongly backlit by bright daylight from the corridor behind so the figure is a soft dark silhouette and the face is completely hidden in shadow. " +
    "In the foreground, slightly soft, an emptied wood desk with a packed cardboard moving box on it (a plant and a mug sticking out). " +
    "Mysterious and slightly ominous, but still soft broadcast K-drama lighting, not a horror look.",
  coworker:
    "Character card of a friendly gossiping coworker: a Korean office worker in their late twenties with a bob haircut, beige cardigan over a light blue shirt, a lanyard with a blank ID badge (no text). " +
    "They lean forward with forearms resting on top of a chest-high frosted glass desk partition that runs across the lower part of the frame, one hand half-covering the mouth as if whispering a secret, eyebrows raised, eyes wide and sparkling with juicy news, a playful conspiratorial smile visible at the edge of the hand. " +
    "Face clearly visible and well lit, waist-up framing. Full-bleed photograph edge to edge, no white border, no frame.",
  samjae:
    "Character card of an invisible villain, shown only as a still life on a warm medium-brown wood office desk, no people: an old yellowed Korean fortune almanac book lying open (pages show only faint blurred brush marks and diagrams, no readable characters), " +
    "a smartphone with a spider-web cracked screen, a few torn-off paper calendar pages scattered and crumpled (no readable numbers), and a loose thin red string curling across everything. " +
    "Real camera photograph, not CGI, not a 3D render: soft even low-contrast office light diffused through the white blinds, only very faint stripes, subtle uneasy mood, slightly high three-quarter angle.",
};

const only = process.argv.slice(2);
const names = only.length ? only : Object.keys(CARDS);

await Promise.all(
  names.map(async (name) => {
    const outPath = join(outDir, `${name}.png`);
    try {
      await generate({ prompt: `${CARDS[name]} ${SET}`, aspectRatio: "1:1", outPath });
      console.log("ok", name);
    } catch (e) {
      console.error("fail", name, e.message);
    }
  })
);
