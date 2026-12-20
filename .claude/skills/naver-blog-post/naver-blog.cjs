// 네이버 블로그 글쓰기 도우미 (Playwright)
// 사용: node .claude/skills/naver-blog-post/naver-blog.cjs <명령> [인자]
//   open                          브라우저 창 열기 (사용자가 직접 로그인)
//   status                        로그인 여부·블로그 아이디 확인
//   write <post.json> [--discard-draft]   새 글 입력 (발행 안 함)
//   save <post.json>              입력한 새 글을 임시저장만 하기 (발행 안 함)
//   append <logNo> <post.json>    발행한 글 끝에 덧붙이기 (발행 안 함)
//   settings <post.json> [--keep-visibility]  발행 설정 창에서 공개 범위·태그 맞추기 (발행 안 함)
//   publish <post.json> [--keep-visibility]   실제 발행
//   verify <blogId> <logNo>       게시된 글 확인
//   close                         창 닫기 (로그인도 사라짐)
// 구조: open이 뒤에서 창을 붙잡고 있는 프로세스를 하나 띄우고, 나머지 명령은 거기에 요청만 보낸다.
//       요청은 이 PC(127.0.0.1)에서, 임시 파일에 적힌 토큰이 있어야만 받는다.
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { spawn } = require("node:child_process");

const SESSION = path.join(os.tmpdir(), "naver-blog-session.json");
const ACTIONS = path.join(__dirname, "actions.cjs");
const COMMANDS = ["status", "write", "save", "append", "settings", "publish", "verify", "close"];

function pw() {
  for (const m of ["playwright", path.join(process.env.APPDATA || "", "npm", "node_modules", "playwright")]) {
    try { return require(m); } catch {}
  }
  throw new Error("playwright가 없어요. npm i -g playwright 후 npx playwright install chromium");
}

async function run(browser, ctx, cmd, rest) {
  delete require.cache[require.resolve(ACTIONS)]; // 스크립트를 고치면 창을 다시 열지 않아도 반영
  const A = require(ACTIONS);
  const flag = (f) => rest.includes(f);
  const pos = rest.filter((a) => !a.startsWith("--"));
  const file = cmd === "append" ? pos[1] : pos[0];
  const post = ["write", "save", "append", "settings", "publish"].includes(cmd) ? A.loadPost(file) : null;
  const shot = post ? path.join(path.dirname(file), `_${cmd}.png`) : path.join(os.tmpdir(), "naver-blog-verify.png");
  const tabs = ctx.pages();
  const p = tabs.find((t) => /\/(postwrite|postupdate)/.test(t.url())) || tabs[tabs.length - 1] || (await ctx.newPage());
  await p.bringToFront();
  const keepVisibility = flag("--keep-visibility");
  if (cmd === "status") return A.status(p);
  if (cmd === "write") return A.write(p, post, { shot, discardDraft: flag("--discard-draft") });
  if (cmd === "save") return A.save(p, post, { shot });
  if (cmd === "append") return A.append(p, pos[0], post, { shot });
  if (cmd === "settings") return A.settings(p, post, { shot, keepVisibility });
  if (cmd === "publish") return A.publish(p, post, { shot, keepVisibility });
  return A.verify(p, pos[0], pos[1], { shot });
}

// 창을 붙잡고 있는 프로세스 (open이 자동으로 실행)
async function serve() {
  const browser = await pw().chromium.launch({ headless: false, args: ["--start-maximized"] });
  const ctx = await browser.newContext({ viewport: null });
  const token = crypto.randomBytes(24).toString("hex");
  const quit = () => { try { fs.unlinkSync(SESSION); } catch {} process.exit(0); };
  browser.on("disconnected", quit);
  // 사용자가 마지막 탭을 닫으면 브라우저도 정리한다
  ctx.on("page", (p) => p.on("close", () => { if (!ctx.pages().length) browser.close(); }));
  let queue = Promise.resolve();
  const server = http.createServer((req, res) => {
    const reply = (code, data) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(data)); };
    if (req.method !== "POST" || req.headers["x-token"] !== token) return reply(403, { error: "권한 없음" });
    let body = "";
    req.on("data", (c) => (body += c)).on("end", () => {
      queue = queue.then(async () => {
        try {
          const { cmd, rest } = JSON.parse(body);
          if (cmd === "ping") return reply(200, { ok: true });
          if (cmd === "close") { reply(200, { closed: true }); return void setTimeout(() => browser.close(), 200); }
          reply(200, await run(browser, ctx, cmd, rest));
        } catch (e) { reply(500, { error: e.message }); }
      });
    });
  });
  const page = await ctx.newPage();
  await page.goto("https://www.naver.com", { waitUntil: "domcontentloaded" });
  server.requestTimeout = 0;
  server.listen(0, "127.0.0.1", () => fs.writeFileSync(SESSION, JSON.stringify({ port: server.address().port, token })));
}

function call(cmd, rest = []) {
  return new Promise((resolve, reject) => {
    let s;
    try { s = JSON.parse(fs.readFileSync(SESSION, "utf8")); } catch { return reject(new Error("열린 창이 없어요. open을 먼저 실행하세요.")); }
    const req = http.request({ host: "127.0.0.1", port: s.port, method: "POST", headers: { "x-token": s.token } }, (res) => {
      let d = "";
      res.on("data", (c) => (d += c)).on("end", () => { const r = JSON.parse(d); r.error ? reject(new Error(r.error)) : resolve(r); });
    });
    req.on("error", () => reject(new Error("창과 연결이 끊겼어요. open을 다시 실행하고 로그인하세요.")));
    req.end(JSON.stringify({ cmd, rest }));
  });
}

async function open() {
  if (await call("ping").catch(() => null)) return { open: true, note: "이미 열려 있는 창을 그대로 써요." };
  try { fs.unlinkSync(SESSION); } catch {}
  spawn(process.execPath, [__filename, "__serve"], { detached: true, stdio: "ignore", windowsHide: true }).unref();
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 500));
    if (fs.existsSync(SESSION) && (await call("ping").catch(() => null))) return { open: true };
  }
  throw new Error("브라우저가 열리지 않았어요.");
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === "__serve") return serve();
  if (cmd !== "open" && !COMMANDS.includes(cmd)) throw new Error("명령: open | " + COMMANDS.join(" | "));
  // 파일 경로는 지금 폴더 기준으로 절대 경로로 바꿔서 보낸다
  const args = rest.map((a) => (/\.json$/i.test(a) ? path.resolve(a) : a));
  const r = cmd === "open" ? await open() : await call(cmd, args);
  console.log(JSON.stringify(r, null, 2));
  process.exit(r.stopped ? 2 : 0);
}
main().catch((e) => { console.error("실패:", e.message); process.exit(1); });
