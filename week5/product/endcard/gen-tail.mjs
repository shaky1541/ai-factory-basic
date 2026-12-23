// 광고 마지막 프레임에서 이어지는 미소 장면 생성 (fal.ai minimax/h3-max-turbo/image-to-video)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const KEY = process.env.FAL_KEY || readFileSync(join(here, "../../../.env"), "utf8").match(/^FAL_KEY\s*=\s*"?([^"\r\n]+)"?/m)[1].trim();
const headers = { Authorization: `Key ${KEY}`, "Content-Type": "application/json" };
const frame = "data:image/png;base64," + readFileSync(join(here, "last-frame.png")).toString("base64");
const body = { ...JSON.parse(readFileSync(join(here, "tail.json"), "utf8")), prompt_expansion_mode: "disabled",
  image_url: frame, end_image_url: frame };
const r = await fetch("https://queue.fal.run/minimax/h3-max-turbo/image-to-video", { method: "POST", headers, body: JSON.stringify(body) });
if (!r.ok) throw new Error(`요청 실패 ${r.status}: ${(await r.text()).slice(0, 500)}`);
const q = await r.json();
for (;;) {
  await new Promise((s) => setTimeout(s, 2000));
  const s = await (await fetch(q.status_url, { headers })).json();
  if (s.error) throw new Error(`생성 실패: ${JSON.stringify(s.error).slice(0, 500)}`);
  if (s.status === "COMPLETED") break;
}
const d = await (await fetch(q.response_url, { headers })).json();
if (!d.video?.url) throw new Error(`영상 없음: ${JSON.stringify(d).slice(0, 500)}`);
writeFileSync(join(here, "tail.mp4"), Buffer.from(await (await fetch(d.video.url)).arrayBuffer()));
console.log("완료 tail.mp4");
