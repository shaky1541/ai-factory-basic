// 산타 CCTV 1컷: 궁디팡팡 5초 영상 (fal.ai minimax/h3-max-turbo, 키는 저장소 루트 .env 의 FAL_KEY)
// 사용: node gen-video.mjs   → _drafts/cut1_notext_v1.mp4 (글자는 finish-video.mjs 가 넣어요)
import { existsSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { falKey } from "../../week2/quest2-2/tone.mjs";
const out = "_drafts/cut1_notext_v1.mp4";
if (existsSync(out)) { console.log("이미 있어요. 덮어쓰지 않아요."); process.exit(); }
// AI가 글자를 뭉개지 않게, 첫 장면에서 글자만 뺀 그림을 보내요 (자르는 위치는 first-frame.png 와 같음)
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", "images/_drafts/first-frame_day_notext_v2.png", "-vf", "crop=1344:756:0:12,scale=1280:720", "_drafts/cut1_start.png"]);
const { readFileSync } = await import("node:fs");
const prompt = "Fixed home security camera high in the corner of the ceiling; the camera never moves, no zoom, no cuts. The grey cat in the Santa hat and cape strolls unhurriedly on all four legs across the wooden floor to the wooden bench, turns around and backs its rump up against the lying man's side with its tail straight up. The man, still holding his phone, sighs and reluctantly reaches down with one hand and pats the cat's lower back near the tail with light, steady pats, while the cat stands still, enjoying it. The woman on the grey sofa keeps sleeping. The cat always stays on four legs, moves like a real cat and keeps its size, hat and cape. Room, furniture and light stay unchanged. Realistic CCTV footage, quiet room sound, soft patting sounds, no music, no speech, no text.";
const headers = { Authorization: `Key ${falKey()}`, "Content-Type": "application/json" };
const body = { prompt, duration: 5, resolution: "768P", prompt_expansion_mode: "disabled", image_url: "data:image/png;base64," + readFileSync("_drafts/cut1_start.png").toString("base64") };
const r = await fetch("https://queue.fal.run/minimax/h3-max-turbo/image-to-video", { method: "POST", headers, body: JSON.stringify(body) });
if (!r.ok) throw new Error(`요청 실패 ${r.status}: ${(await r.text()).slice(0, 300)}`);
const q = await r.json();
console.log("요청", q.request_id);
for (;;) {
  await new Promise((s) => setTimeout(s, 3000));
  const s = await (await fetch(q.status_url, { headers })).json();
  if (s.error) throw new Error(`실패: ${JSON.stringify(s.error).slice(0, 300)}`);
  if (s.status === "COMPLETED") break;
}
const d = await (await fetch(q.response_url, { headers })).json();
if (!d.video?.url) throw new Error(`영상 없음: ${JSON.stringify(d).slice(0, 300)}`);
writeFileSync(out, Buffer.from(await (await fetch(d.video.url)).arrayBuffer()));
console.log("완료", out);
