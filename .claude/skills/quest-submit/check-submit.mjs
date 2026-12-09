#!/usr/bin/env node
// 퀘스트 제출 전 검사: 올리면 안 되는 파일/내용을 찾는다.
// 사용법: node check-submit.mjs <대상 폴더> [<대상 폴더> ...]
// 종료 코드: 0 = 통과(경고만 있음), 1 = 금지 항목 발견, 2 = 사용법 오류

import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";

// ── 규칙: 여기만 고치면 된다 ──────────────────────────────
const RULES = [
  { level: "error", why: "'올리지말것' 메모 파일", test: (f) => /올리지\s*말것/.test(f) },
  { level: "error", why: "수업 원본 메모(1202.txt)", test: (f) => /(^|\/)1202\.txt$/.test(f) },
  { level: "error", why: ".env 비밀 파일", test: (f) => /(^|\/)\.env(\.|$)/.test(f) },
  { level: "warn", why: "_drafts 시안 폴더", test: (f) => /(^|\/)_drafts\//.test(f) },
  { level: "warn", why: "node_modules 폴더", test: (f) => /(^|\/)node_modules\//.test(f) },
];

const SECRET_PATTERNS = [
  { why: "FAL_KEY 값", re: /FAL_KEY\s*[=:]\s*["']?[A-Za-z0-9_\-:]{16,}/ },
  { why: "OpenAI/Anthropic 형식 키", re: /\bsk-(ant-)?[A-Za-z0-9_\-]{20,}/ },
  { why: "AWS 액세스 키", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { why: "GitHub 토큰", re: /\bgh[pousr]_[A-Za-z0-9]{30,}/ },
  { why: "fal.ai 형식 키(id:secret)", re: /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:[0-9a-f]{20,}/ },
  { why: "API 키 값", re: /\b(api[_-]?key|secret|token)\s*[=:]\s*["'][A-Za-z0-9_\-]{24,}["']/i },
];

const BIG_FILE_MB = 10;
const TEXT_EXT = /\.(html?|css|m?js|cjs|ts|tsx|jsx|json|md|txt|py|env|ya?ml|toml|ini|sh|ps1)$/i;
// ─────────────────────────────────────────────────────────

const targets = process.argv.slice(2);
if (targets.length === 0) {
  console.error("사용법: node check-submit.mjs <대상 폴더> [...]");
  process.exit(2);
}

const git = (...args) =>
  execFileSync("git", ["-c", "core.quotepath=false", ...args], { encoding: "utf8" });

const root = git("rev-parse", "--show-toplevel").trim();
process.chdir(root);

// 올라갈 파일 = 이미 추적 중인 파일 + 무시되지 않은 새 파일
const files = git("ls-files", "--cached", "--others", "--exclude-standard", "-z", "--", ...targets)
  .split("\0")
  .filter(Boolean);

if (files.length === 0) {
  console.error(`검사할 파일이 없습니다: ${targets.join(", ")}`);
  process.exit(2);
}

const errors = [];
const warns = [];

for (const f of files) {
  for (const r of RULES) {
    if (r.test(f)) (r.level === "error" ? errors : warns).push(`${f} — ${r.why}`);
  }

  let size = 0;
  try {
    size = statSync(f).size;
  } catch {
    continue; // 삭제된 파일
  }
  if (size > BIG_FILE_MB * 1024 * 1024) {
    warns.push(`${f} — ${(size / 1024 / 1024).toFixed(1)}MB (큰 파일)`);
  }

  if (TEXT_EXT.test(f) && size < 2 * 1024 * 1024) {
    const lines = readFileSync(f, "utf8").split(/\r?\n/);
    lines.forEach((line, i) => {
      for (const p of SECRET_PATTERNS) {
        if (p.re.test(line)) errors.push(`${f}:${i + 1} — ${p.why}처럼 보이는 문자열`);
      }
    });
  }
}

console.log(`\n📦 검사 대상: ${targets.join(", ")} (${files.length}개 파일)\n`);
if (errors.length) {
  console.log("❌ 올리면 안 되는 항목");
  errors.forEach((e) => console.log("   " + e));
  console.log();
}
if (warns.length) {
  console.log("⚠️  확인이 필요한 항목");
  warns.forEach((w) => console.log("   " + w));
  console.log();
}
if (!errors.length && !warns.length) console.log("✅ 문제 없음 — 제출해도 됩니다.\n");
else if (!errors.length) console.log("✅ 금지 항목 없음 — 경고만 확인하고 제출하세요.\n");
else console.log(`🚫 금지 항목 ${errors.length}개 — 정리하기 전에는 올리지 마세요.\n`);

process.exit(errors.length ? 1 : 0);
