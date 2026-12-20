// Vercel 배포: 프로젝트 연결 → 날씨 키를 Vercel 환경변수에 저장 → 배포. 키는 화면에 찍지 않아요.
// 실행: node week4/quest/q6-weather-share/deploy.mjs
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT = "hamtonyang-weather", NAME = "OPENWEATHER_API_KEY";
const here = dirname(fileURLToPath(import.meta.url));
const key = readFileSync(join(here, "../../../.env"), "utf8").match(new RegExp(`^${NAME}=(.*)$`, "m"))?.[1]?.trim().replace(/^["']|["']$/g, "");
if (!key) throw new Error(`.env 에 ${NAME} 가 없어요`);

// 컴퓨터 이름이 한글이면 Vercel CLI가 멈춰서, 이 실행 동안만 영어 이름으로 알려 줘요.
const shim = join(tmpdir(), "vercel-hostname.cjs");
writeFileSync(shim, "require('os').hostname = () => 'my-pc';\n");
const env = { ...process.env, NODE_OPTIONS: `--require "${shim.replaceAll("\\", "/")}"` };

function vercel(args, { input, canFail } = {}) {
  const r = spawnSync(`vercel ${args}`, { cwd: here, env, shell: true, input, stdio: [input ? "pipe" : "inherit", "inherit", "inherit"] });
  if (r.status !== 0 && !canFail) { console.error(`\n멈춤: vercel ${args}`); process.exit(1); }
}
vercel(`project add ${PROJECT}`, { canFail: true }); // 이미 있으면 그대로 써요
vercel(`link --yes --project ${PROJECT}`);
vercel(`env add ${NAME} --environment production --sensitive --force --yes`, { input: key });
vercel("deploy --prod --yes");
