// 포스터 후보 재료 생성: node gen-posters.mjs fingers|forest|call|video [...]
// 그림은 Nano Banana, 영상은 Kling(이미지 → 영상)으로 만들어요. 결과는 images/_drafts/ 에 저장돼요.
import { readFileSync, writeFileSync, existsSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generate, falKey } from "./tone.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const img = (f) => join(here, "images", "occult", f);
const draft = (f) => join(here, "images", "_drafts", f);

const TONE =
  "Photographic production still from a Korean rural occult mystery film. Damp moss green and ink black, muddy brown; vermilion red is the only strong accent. " +
  "Deep but readable shadows, fine film grain, slow dread, dry deadpan humour underneath. Realistic skin texture. " +
  "All people are original fictional characters, not resembling any real actor. The picture fills the whole vertical frame, no borders or black bars. No text, letters, numbers, logos or watermark.";

export const JOBS = {
  fingers: ["shaman.jpg", "Vertical film poster. Extreme close, the shaman from the reference image thrusts his hand toward the camera holding up exactly three fingers (index, middle, ring), each finger tied with a thin vermilion red thread whose loose ends trail down out of frame. The hand is sharp and large in the upper centre; his solemn face is softly out of focus behind it, lit by candles from below, rainbow saekdong sleeve. The bottom third falls into near black, empty for a title."],
  forest: ["senior.jpg", "Vertical picture of a dense Korean mountain forest on a misty night, black crooked tree trunks from edge to edge, ferns and wet leaves on the ground. The old man from the reference image, holding his cardboard office box, stands half hidden behind a trunk in the middle distance on the right side at mid-height, staring straight at the camera. He is the only person. Moonlit and evenly readable everywhere so every part of the picture has detail. The bottom quarter is dark wet leaves."],
  call: ["senior.jpg", "Vertical picture. The old man from the reference image sits very upright in somebody else's office chair at a messy desk in a dark modern Korean office at night, lit only by the monitor glow from below, hands folded on the desk beside his cardboard box, dripping rain water, looking straight at the camera with an unnervingly polite little smile. Frontal symmetrical framing. The bottom third is the dark desk front, empty."],
};
export const VIDEO_MODEL = "fal-ai/kling-video/v2.5-turbo/pro/image-to-video";
export const VIDEO_PROMPT =
  "Static locked camera. Rain falls through the dark forest, mist drifts, the yellow paper talismans swing on their red threads. The woman stands still, breathing, then her eyes shift sideways as she senses something. Far behind her, the black-haired man in his forties carrying the box slowly walks toward her. Quiet dread, no cuts, no camera movement, no text.";

async function video() {
  const h = { Authorization: `Key ${falKey()}`, "Content-Type": "application/json" };
  const image_url = `data:image/jpeg;base64,${readFileSync(img("poster.jpg")).toString("base64")}`;
  const res = await fetch(`https://queue.fal.run/${VIDEO_MODEL}`, { method: "POST", headers: h, body: JSON.stringify({ prompt: VIDEO_PROMPT, image_url, duration: "5" }) });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 300)}`);
  const job = await res.json();
  for (;;) {
    await new Promise((r) => setTimeout(r, 4000));
    const s = await (await fetch(job.status_url, { headers: h })).json();
    if (s.status === "COMPLETED") break;
    if (!["IN_QUEUE", "IN_PROGRESS"].includes(s.status)) throw new Error(JSON.stringify(s).slice(0, 300));
  }
  const data = await (await fetch(job.response_url, { headers: h })).json();
  if (!data.video?.url) throw new Error(JSON.stringify(data).slice(0, 300));
  writeFileSync(draft(`moving-${Date.now()}.mp4`), Buffer.from(await (await fetch(data.video.url)).arrayBuffer()));
}

await Promise.all(process.argv.slice(2).map(async (name) => {
  try {
    if (name === "video") await video();
    else {
      const outPath = draft(`${name}.png`);
      if (existsSync(outPath)) renameSync(outPath, draft(`${name}-${Date.now()}.png`));
      const [ref, prompt] = JOBS[name];
      await generate({ prompt, aspectRatio: "2:3", outPath, refs: [img(ref)], tone: TONE });
    }
    console.log("완료", name);
  } catch (e) { console.error("실패", name, e.message); process.exitCode = 1; }
}));
