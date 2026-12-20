// 녹음 파일을 한국어로 받아쓰기 (OpenAI gpt-transcribe)
// 사용: node transcribe.mjs <녹음파일> [저장할 파일=transcript.md]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const here = import.meta.dirname;
const OK_TYPES = [".flac", ".mp3", ".mp4", ".mpeg", ".mpga", ".m4a", ".ogg", ".wav", ".webm"];
const MAX = 24 * 1024 * 1024; // API 한도 25MB보다 조금 작게

function apiKey() {
  // 폴더를 옮겨도 되도록, 위쪽 폴더로 올라가며 .env를 찾는다
  let dir = here;
  while (!fs.existsSync(path.join(dir, ".env")) && path.dirname(dir) !== dir) dir = path.dirname(dir);
  const env = path.join(dir, ".env");
  const m = fs.existsSync(env) && fs.readFileSync(env, "utf8").match(/^OPENAI_API_KEY\s*=\s*"?([^"\r\n]+)"?/m);
  if (!m) throw new Error(".env에 OPENAI_API_KEY가 없어요.");
  return m[1].trim();
}

async function main() {
  const [input, output = path.join(here, "transcript.md")] = process.argv.slice(2);
  if (!input || !fs.existsSync(input)) throw new Error("녹음 파일을 찾을 수 없어요: " + (input ?? "(파일 이름 없음)"));
  if (fs.existsSync(output)) throw new Error(`${output} 파일이 이미 있어요. 덮어쓰지 않으려고 멈췄어요.`);

  const key = apiKey();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "voice-"));
  try {
    let file = input;
    // 지원하지 않는 형식이거나 너무 크면 작은 mp3로 바꿔서 보낸다
    if (!OK_TYPES.includes(path.extname(input).toLowerCase()) || fs.statSync(input).size > MAX) {
      file = path.join(tmp, "voice.mp3");
      execFileSync("ffmpeg", ["-v", "error", "-i", input, "-vn", "-ac", "1", "-b:a", "64k", file]);
    }
    const form = new FormData();
    form.append("model", "gpt-transcribe");
    form.append("languages[]", "ko");
    form.append("file", new Blob([fs.readFileSync(file)]), "voice" + path.extname(file).toLowerCase());
    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const code = data.error?.code ?? data.error?.type ?? "알 수 없음";
      const hint = res.status === 401 ? " → 키가 만료됐거나 틀렸어요. 새 키를 .env에 넣어 주세요." : "";
      throw new Error(`받아쓰기 실패 (${res.status}, ${code})${hint}`); // 메시지 원문에는 키 일부가 섞일 수 있어 코드만 출력
    }
    if (!data.text?.trim()) throw new Error("받아쓴 내용이 비어 있어요. 녹음 소리를 확인해 주세요.");
    fs.writeFileSync(output, `# 받아쓴 글\n\n${data.text.trim()}\n`);
    console.log(`완성: ${output} (${data.text.trim().length}자)`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
main().catch((e) => { console.error("실패:", e.message); process.exitCode = 1; });
