// 광고 컷과 영상 생성기 (fal.ai). 실행할 때마다 비용이 들어요.
// 사용법: node gen.mjs cut    → ad-cut.png (nano-banana/edit, 1장 $0.0398)
//         node gen.mjs video  → ad-raw.mp4 (h3-max-turbo, 768P 5초 $0.20)
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { dirname, join, extname, basename } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const mode = process.argv[2];
if (!["cut", "video"].includes(mode)) throw new Error("cut 또는 video를 적어 주세요.");
const KEY = process.env.FAL_KEY || readFileSync(join(here, "../../.env"), "utf8").match(/^FAL_KEY\s*=\s*"?([^"\r\n]+)"?/m)[1].trim();
const headers = { Authorization: `Key ${KEY}`, "Content-Type": "application/json" };
const json = (f) => JSON.parse(readFileSync(join(here, f), "utf8"));
const image = (f, type) => `data:image/${type};base64,` + readFileSync(join(here, f)).toString("base64");
const cutBody = () => {
  const { references = ["item.jpg"], ...input } = json("ad-cut.json");
  return { ...input, image_urls: references.map((f) => image(f, f.endsWith(".png") ? "png" : "jpeg")) };
};
const job = mode === "cut"
  ? { model: "fal-ai/nano-banana/edit", out: "ad-cut.png", body: cutBody() }
  : { model: "minimax/h3-max-turbo/image-to-video", out: "ad-raw.mp4", body: { ...json("ad-video.json"), prompt_expansion_mode: "disabled", image_url: image("ad-cut.png", "png") } };
const r = await fetch(`https://queue.fal.run/${job.model}`, { method: "POST", headers, body: JSON.stringify(job.body) });
if (!r.ok) throw new Error(`요청 실패 ${r.status}: ${(await r.text()).slice(0, 500)}`);
const q = await r.json();
console.log(`요청 ${q.request_id}`);
for (;;) {
  await new Promise((s) => setTimeout(s, 2000));
  const s = await (await fetch(q.status_url, { headers })).json();
  if (s.error) throw new Error(`생성 실패: ${JSON.stringify(s.error).slice(0, 500)}`);
  if (s.status === "COMPLETED") break;
}
const d = await (await fetch(q.response_url, { headers })).json();
const url = d.video?.url || d.images?.[0]?.url;
if (!url) throw new Error(`결과 없음: ${JSON.stringify(d).slice(0, 500)}`);
const data = Buffer.from(await (await fetch(url)).arrayBuffer());
const out = join(here, job.out);
if (existsSync(out)) { // 이전 시안은 지우지 않고 보관
  const drafts = join(here, "_drafts"), ext = extname(out), name = basename(out, ext);
  mkdirSync(drafts, { recursive: true });
  let n = 1;
  while (existsSync(join(drafts, `${name}_v${n}${ext}`))) n++;
  renameSync(out, join(drafts, `${name}_v${n}${ext}`));
}
writeFileSync(out, data);
console.log(`완료 ${job.out}`);
