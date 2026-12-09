// week3 포스터 퀘스트 공용 톤 (week2/quest2-2/tone.mjs 복사본): 사용자가 가장 마음에 들어 한 Nano Banana 스틸(회의실 물벼락) 톤을 글로 옮긴 것.
// 포스터·등장인물·스틸 스크립트가 모두 이 파일을 불러 써서 톤을 맞춰요.
// 모델: fal-ai/nano-banana (참고 이미지를 넘길 땐 fal-ai/nano-banana/edit)
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const MODEL = "fal-ai/nano-banana";

export const TONE =
  "Realistic production still from a current Korean weekday-evening TV drama (broadcast K-drama look, not a movie poster look). " +
  "Even, soft, neutral-to-slightly-warm lighting: diffused overhead office panel light mixed with daylight through horizontal blinds, gentle contrast, no harsh shadows, no neon, no heavy teal-orange grade. " +
  "Slightly desaturated natural colours: charcoal and navy suits, white shirts, beige, warm medium-brown wood, soft grey frosted glass. " +
  "Clean modern Korean interiors with frosted glass partitions, potted plants, tidy props. " +
  "Natural Korean faces with real skin texture and light TV makeup, believable everyday expressions pushed to melodrama at the key moment. " +
  "Eye-level medium-wide framing that shows the whole scene and every character clearly, moderate depth of field (background softly readable, not heavy bokeh). " +
  "Photographic, sharp, natural. No text, no captions, no readable signs, no logos, no watermark. All people are fictional.";

export function falKey() {
  const here = dirname(fileURLToPath(import.meta.url));
  const envPath = join(here, "..", "..", "..", ".env");
  let key = process.env.FAL_KEY;
  if (!key && existsSync(envPath)) {
    const m = readFileSync(envPath, "utf8").match(/^FAL_KEY\s*=\s*"?([^"\r\n]+)"?/m);
    if (m) key = m[1].trim();
  }
  if (!key) throw new Error("FAL_KEY가 없어요 (.env 확인).");
  return key;
}

// 프롬프트(와 선택적으로 참고 이미지 경로들)로 한 장을 만들어 outPath에 저장해요.
export async function generate({ prompt, aspectRatio = "16:9", outPath, refs = [] }) {
  const body = { prompt: `${prompt} ${TONE}`, num_images: 1, aspect_ratio: aspectRatio, output_format: "png" };
  let endpoint = `https://fal.run/${MODEL}`;
  if (refs.length) {
    body.image_urls = refs.map((p) => `data:image/png;base64,${readFileSync(p).toString("base64")}`);
    endpoint += "/edit";
  }
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { Authorization: `Key ${falKey()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`fal 실패 (${res.status}): ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const url = data.images?.[0]?.url;
  if (!url) throw new Error(`이미지 주소 없음: ${JSON.stringify(data).slice(0, 200)}`);
  const { writeFileSync } = await import("node:fs");
  writeFileSync(outPath, Buffer.from(await (await fetch(url)).arrayBuffer()));
  return outPath;
}
