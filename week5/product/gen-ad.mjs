// 바나나맛우유 가로 광고 생성기 (fal.ai minimax/h3-max-turbo/reference-to-video)
// 사용법: node gen-ad.mjs   (다시 실행하면 이전 영상은 _drafts/로 옮김)
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const KEY = process.env.FAL_KEY || readFileSync(join(here, "../../.env"), "utf8").match(/^FAL_KEY\s*=\s*"?([^"\r\n]+)"?/m)[1].trim();
const headers = { Authorization: `Key ${KEY}`, "Content-Type": "application/json" };
const { references, ...input } = JSON.parse(readFileSync(join(here, "ad.json"), "utf8"));
const body = {
  ...input,
  prompt_expansion_mode: "disabled",
  reference_image_urls: references.map((f) => "data:image/jpeg;base64," + readFileSync(join(here, f)).toString("base64")),
};
const r = await fetch("https://queue.fal.run/minimax/h3-max-turbo/reference-to-video", { method: "POST", headers, body: JSON.stringify(body) });
if (!r.ok) throw new Error(`요청 실패 ${r.status}: ${(await r.text()).slice(0, 500)}`);
const q = await r.json();
console.log(`요청 ${q.request_id}`);
for (;;) {
  await new Promise((s) => setTimeout(s, 3000));
  const s = await (await fetch(q.status_url, { headers })).json();
  if (s.error) throw new Error(`생성 실패: ${JSON.stringify(s.error).slice(0, 500)}`);
  if (s.status === "COMPLETED") break;
}
const d = await (await fetch(q.response_url, { headers })).json();
if (!d.video?.url) throw new Error(`영상 없음: ${JSON.stringify(d).slice(0, 500)}`);
const data = Buffer.from(await (await fetch(d.video.url)).arrayBuffer());
const out = join(here, "banana-milk-ad.mp4");
if (existsSync(out)) {
  const drafts = join(here, "_drafts");
  mkdirSync(drafts, { recursive: true });
  let n = 1;
  while (existsSync(join(drafts, `banana-milk-ad_v${n}.mp4`))) n++;
  renameSync(out, join(drafts, `banana-milk-ad_v${n}.mp4`));
}
writeFileSync(out, data);
console.log("완료 banana-milk-ad.mp4");
