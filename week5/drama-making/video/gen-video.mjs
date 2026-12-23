// 「와이파이 굿」 영상 클립 생성기 (fal.ai minimax/h3-max-turbo)
// 사용법: node gen-video.mjs [클립이름,클립이름]   (이미 있는 클립은 건너뜀, 이름을 주면 다시 만들고 이전 것은 clips/_drafts/로)
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const KEY = process.env.FAL_KEY || readFileSync(join(here, "../../../.env"), "utf8").match(/^FAL_KEY\s*=\s*"?([^"\r\n]+)"?/m)[1].trim();
const headers = { Authorization: `Key ${KEY}`, "Content-Type": "application/json" };
const { common, clips } = JSON.parse(readFileSync(join(here, "clips.json"), "utf8"));
const only = process.argv[2]?.split(",");
const img = (n) => "data:image/png;base64," + readFileSync(join(here, "../images", `${n}.png`)).toString("base64");
const drafts = join(here, "clips/_drafts");
mkdirSync(drafts, { recursive: true });

async function make(name, c) {
  const out = join(here, "clips", `${name}.mp4`);
  if (existsSync(out) && !only) return console.log(`건너뜀 ${name}`);
  const body = { prompt: `${c.prompt} ${common}`, duration: c.duration, resolution: "768P", image_url: img(c.start), prompt_expansion_mode: "disabled" };
  if (c.end) body.end_image_url = img(c.end);
  const r = await fetch("https://queue.fal.run/minimax/h3-max-turbo/image-to-video", { method: "POST", headers, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${name} 요청 실패 ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const q = await r.json();
  console.log(`요청 ${name} ${q.request_id}`);
  for (;;) {
    await new Promise((s) => setTimeout(s, 3000));
    const s = await (await fetch(q.status_url, { headers })).json();
    if (s.error) throw new Error(`${name} 실패: ${JSON.stringify(s.error).slice(0, 300)}`);
    if (s.status === "COMPLETED") break;
  }
  const d = await (await fetch(q.response_url, { headers })).json();
  if (!d.video?.url) throw new Error(`${name} 영상 없음: ${JSON.stringify(d).slice(0, 300)}`);
  const data = Buffer.from(await (await fetch(d.video.url)).arrayBuffer());
  if (existsSync(out)) { let n = 1; while (existsSync(join(drafts, `${name}_old${n}.mp4`))) n++; renameSync(out, join(drafts, `${name}_old${n}.mp4`)); }
  writeFileSync(out, data);
  console.log(`완료 ${name}`);
}
const jobs = Object.entries(clips).filter(([n]) => !only || only.includes(n));
for (const r of await Promise.allSettled(jobs.map(([n, c]) => make(n, c)))) if (r.status === "rejected") { console.error(r.reason.message); process.exitCode = 1; }
