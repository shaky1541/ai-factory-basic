// 오컬트 미스터리 버전 이미지 생성: node gen-occult.mjs <이름> [<이름>...]
// 결과는 images/_drafts/occult/ 에 저장돼요. 등장인물은 모두 가상의 인물이에요 (실제 배우 사진은 쓰지 않아요).
import { mkdirSync, existsSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generate } from "./tone.mjs";

const out = join(dirname(fileURLToPath(import.meta.url)), "images", "_drafts", "occult");
mkdirSync(out, { recursive: true });

const TONE =
  "Photographic production still from a Korean rural occult mystery film. Overcast wet mountain-village atmosphere, damp moss green and ink black, muddy brown, faded cloth; vermilion red is the only strong accent. " +
  "Natural available light, deep but readable shadows, fine film grain, slow dread, dry deadpan humour underneath. Realistic skin texture, hardly any makeup. " +
  "All people are original fictional characters, not resembling any real actor or celebrity. No text, letters, numbers, logos or watermark.";

const HERO = "a fictional Korean woman of 35, office worker and graduate student, dark hair in a loose low tie with stray wet strands, oval face, small scar through one eyebrow, wary stubborn eyes, oversized dark olive field jacket over a white shirt";
const SENIOR = "a fictional stocky Korean man of about 64, cropped grey hair, square jaw, bushy eyebrows, an old brown work jumper with a blank office lanyard still around his neck, unnervingly calm stare";
const SHAMAN = "a fictional Korean male shaman of about 45, long hair tied in a topknot, thin moustache, black gauze ritual robe with rainbow striped saekdong sleeves";
const COWORKER = "a fictional Korean man of 37, gossipy office coworker, round friendly face, thick-rimmed glasses, clear plastic raincoat over a navy office shirt";

const JOBS = {
  hero: ["1:1", `Chest-up portrait of ${HERO}, standing under dripping tiled eaves, a stone wall behind, looking just past the camera.`],
  senior: ["1:1", `Portrait of ${SENIOR}, standing in wet ferns at the edge of a dark forest, holding a cardboard office box with a plant in it, seen between two dark out-of-focus door boards, looking straight at the camera.`],
  shaman: ["1:1", `Portrait of ${SHAMAN}, seated cross-legged in a dim shrine room lit by candles, holding a brass bell rattle, one eyebrow raised, about to deliver bad news.`],
  coworker: ["1:1", `Portrait of ${COWORKER}, in pouring rain beside a corrugated metal wall, one hand cupped to his mouth telling a rumour, wide excited eyes.`],
  poster: ["2:3", `Vertical film poster photograph. In a dark wet mountain forest at dusk, ${HERO} stands small but clear in the centre of a muddy path, facing the camera, gripping a thick clipped stack of thesis paper. Behind her, between the black tree trunks, far back, the still silhouette of a stocky old man holding a cardboard office box. Blank plain yellow paper talismans tied with red thread hang from branches above. The bottom third is dark empty mud and mist, left quiet for a title.`, ["hero"]],
  wide: ["16:9", `Wide establishing shot: a misty rain-soaked Korean mountain village at dusk, tiled roofs, dark forest behind. On the right third, seen from behind, ${HERO} stands on the muddy path with a broken umbrella, looking up toward a single lit shrine house with red cloth. The left half is dark empty forest and mist.`, ["hero"]],
  reading: ["16:9", `In a small candlelit shrine room, ${SHAMAN} (second reference image) leans over a low wooden table scattered with rice grains and brass coins, raising three fingers; opposite him ${HERO} (first reference image) stares in disbelief, a cracked smartphone on the table.`, ["hero", "shaman"]],
  ritual: ["16:9", `Night ritual in a tiled-roof courtyard. ${SHAMAN} (second reference image) leaps mid-dance with rainbow sleeves blurred; a large bonfire at right; in the foreground ${HERO} (first reference image) sits on a straw mat stubbornly typing on a laptop, ignoring it all.`, ["hero", "shaman"]],
  rumor: ["16:9", `In heavy rain by a village bus stop, ${COWORKER} (second reference image) whispers urgently to ${HERO} (first reference image); a paper cup of coffee is falling from her hand.`, ["hero", "coworker"]],
  back: ["16:9", `A dim modern Korean office at night, storm outside. Through the opening glass door walks ${SENIOR} (second reference image), soaked by rain, carrying a cardboard office box, leaving muddy footprints on the carpet. In the foreground ${HERO} (first reference image) slowly turns at her desk.`, ["hero", "senior"]],
};

await Promise.all(process.argv.slice(2).map(async (name) => {
  const [aspectRatio, prompt, refNames = []] = JOBS[name];
  const outPath = join(out, `${name}.png`);
  if (existsSync(outPath)) renameSync(outPath, join(out, `${name}-${Date.now()}.png`)); // 시안은 지우지 않기
  const refs = refNames.map((r) => join(out, `${r}.png`));
  const keep = refs.length ? "Keep the faces and clothing of the people in the reference images identical. " : "";
  try { await generate({ prompt: keep + prompt, aspectRatio, outPath, refs, tone: TONE }); console.log("완료", name); }
  catch (e) { console.error("실패", name, e.message); process.exitCode = 1; }
}));
