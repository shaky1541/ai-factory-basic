// 네이버 블로그 화면 조작 모음. 모든 함수는 Playwright page를 받아 동작한다. (naver-blog.cjs가 불러 씀)
const fs = require("node:fs");
const path = require("node:path");

const VIS = { 전체공개: "전체공개", 이웃공개: "이웃공개", 서로이웃공개: "서로이웃공개", 비공개: "비공개" };
const clean = (s) => s.replace(/[\s\u200b]/g, "");

// 로그인 상태와 내 블로그 아이디 확인
async function status(p) {
  await p.goto("https://blog.naver.com/MyBlog.naver", { waitUntil: "load" });
  await p.waitForTimeout(1500);
  const u = new URL(p.url());
  if (u.hostname !== "blog.naver.com") return { loggedIn: false, url: u.origin + u.pathname };
  const blogId = u.searchParams.get("blogId") || u.pathname.split("/")[1];
  return blogId && !/\.naver$/.test(blogId) ? { loggedIn: true, blogId } : { loggedIn: false, url: u.origin + u.pathname };
}

async function needLogin(p, want) {
  const s = await status(p);
  if (!s.loggedIn) throw new Error("로그인이 안 되어 있어요. 열린 창에서 사용자가 직접 로그인해야 해요.");
  if (s.blogId !== want) throw new Error(`로그인된 블로그(${s.blogId})가 post.json의 blogId(${want})와 달라요. 어느 블로그에 쓸지 사용자에게 확인하세요.`);
  return s.blogId;
}

// post.json 읽고 검사
function loadPost(file) {
  const post = JSON.parse(fs.readFileSync(file, "utf8"));
  const dir = path.dirname(path.resolve(file));
  if (!post.blogId) throw new Error("post.json에 blogId가 필요해요. status로 확인한 아이디를 사용자에게 확인받고 적으세요.");
  if (!Array.isArray(post.body) || !post.body.length) throw new Error("post.json에 body 배열이 필요해요.");
  post.body = post.body.map((b) => {
    if (typeof b === "string") return b;
    if (!b || !b.image) throw new Error('body 항목은 문자열 또는 {"image": "경로"} 여야 해요.');
    const image = path.resolve(dir, b.image);
    if (!fs.existsSync(image)) throw new Error("이미지가 없어요: " + image);
    return { image };
  });
  post.visibility = post.visibility || "전체공개";
  if (!VIS[post.visibility]) throw new Error("visibility는 " + Object.keys(VIS).join("/") + " 중 하나여야 해요.");
  post.tags = (post.tags || []).map((t) => t.replace(/^#/, "").replace(/\s/g, ""));
  return post;
}

async function closeHelp(p) {
  const c = p.locator(".se-help-panel-close-button").first();
  if ((await c.count()) && (await c.isVisible())) await c.click({ timeout: 5000 });
}

const popups = (p) =>
  p.locator(".se-popup").evaluateAll((a) => a.filter((e) => e.offsetParent).map((e) => e.innerText.trim().slice(0, 200)));

// 빈 칸에 첫 글자가 들어갈 때 편집기가 다시 그려지며 커서가 튀므로, slowStart면 처음 몇 글자를 천천히 넣는다
async function typeText(p, text, slowStart = false) {
  let i = 0;
  for (const ch of text) {
    await p.keyboard.insertText(ch);
    await p.waitForTimeout(slowStart && i++ < 5 ? 300 : 40);
  }
  await p.waitForTimeout(200);
}

// 입력된 본문이 원고와 같은지 확인
async function checkBody(p, body) {
  const got = clean((await p.locator(".se-section-text").allInnerTexts()).join(""));
  const want = clean(body.filter((b) => typeof b === "string").join(""));
  if (!got.endsWith(want)) throw new Error("본문이 원고와 달라요. 발행하지 말고 화면을 확인하세요.");
}

// 이미지를 올리면 오른쪽 패널이 열려 본문을 가릴 때가 있어 닫는다
async function closeSidebar(p) {
  const btn = p.locator('.se-sidebar button[class*="close"]');
  for (let i = 0; i < (await btn.count()); i++)
    if (await btn.nth(i).isVisible()) { await btn.nth(i).click({ timeout: 3000 }); await p.waitForTimeout(500); break; }
  const left = await p.locator(".se-sidebar button").evaluateAll((a) => a.filter((e) => e.offsetParent).map((e) => e.className + "|" + e.innerText.trim().slice(0, 15)).slice(0, 15));
  p.__sidebar = left; // 클릭이 막히면 오류 메시지에 보여 준다
}

// 글 맨 끝으로 커서를 옮긴다. 이 편집기는 Ctrl+End가 듣지 않아 마지막 줄 끝을 클릭하고 End를 누른다.
// 편집기가 커서를 직접 그리므로(.se-caret 등) 화면 좌표로 글 끝에 있는지 확인한다.
async function toEnd(p, target) {
  await closeSidebar(p);
  const last = target || p.locator(".se-section-text .se-text-paragraph").last();
  for (let i = 0; i < 4; i++) {
    await last.scrollIntoViewIfNeeded();
    const box = await last.boundingBox();
    await last.click({ position: { x: box.width - 3, y: box.height - 6 }, timeout: 5000 }).catch((e) => {
      throw new Error("본문을 클릭하지 못했어요. 열린 패널 버튼: " + JSON.stringify(p.__sidebar || []) + " / " + e.message.split("\n")[0]);
    });
    await p.waitForTimeout(600);
    await p.keyboard.press("End");
    await p.waitForTimeout(500);
    const atEnd = await last.evaluate((e) => {
      const r = document.createRange();
      r.selectNodeContents(e);
      const end = [...r.getClientRects()].pop() || e.getBoundingClientRect();
      const carets = [...document.querySelectorAll('[class*="caret"], [class*="cursor"]')]
        .map((c) => c.getBoundingClientRect()).filter((c) => c.width > 0 && c.width <= 3 && c.height > 8);
      return carets.some((c) => Math.abs(c.left - end.right) < 6 && c.top < end.bottom && c.bottom > end.top);
    });
    if (atEnd) return;
  }
  throw new Error("커서를 원하는 위치로 옮기지 못했어요. 발행하지 말고 화면을 확인하세요.");
}

async function addBlocks(p, body) {
  for (let i = 0; i < body.length; i++) {
    const b = body[i];
    if (typeof b === "string") {
      if (b) await typeText(p, b, i === 0 || typeof body[i - 1] !== "string");
      // 바로 뒤가 이미지면 줄을 더 만들지 않는다 (이미지가 새 블록으로 들어감)
      if (i < body.length - 1 && typeof body[i + 1] === "string") await p.keyboard.press("Enter");
    } else {
      const before = await p.locator(".se-section-image img").count();
      const wait = p.waitForEvent("filechooser", { timeout: 10000 });
      await p.locator(".se-image-toolbar-button").first().click({ timeout: 5000 });
      await (await wait).setFiles(b.image);
      await p.locator(".se-section-image img").nth(before).waitFor({ timeout: 60000 });
      await p.waitForTimeout(3000); // 업로드 마무리
      await toEnd(p);
    }
  }
}

async function summary(p, shot) {
  await p.waitForTimeout(800);
  if (shot) await p.screenshot({ path: shot, timeout: 15000 });
  return {
    title: (await p.locator(".se-section-documentTitle").first().innerText()).trim(),
    blocks: await p.locator(".se-component:not(.se-documentTitle)").evaluateAll((a) =>
      a.map((e) => (e.classList.contains("se-image") ? "[이미지]" : e.innerText.trim()))),
    screenshot: shot,
  };
}

// 제목 입력. 편집기가 늦게 준비되면 앞 글자가 빠지므로, 들어간 값을 확인하고 다르면 다시 쓴다.
async function setTitle(p, text) {
  const title = p.locator(".se-section-documentTitle").first();
  for (let i = 0; i < 3; i++) {
    await title.locator(".se-text-paragraph").first().click({ timeout: 5000 });
    await p.waitForTimeout(700);
    await p.keyboard.press("End");
    await p.keyboard.press("Shift+Home");
    if (!["", "제목"].includes(clean(await title.innerText()))) await p.keyboard.press("Delete");
    await p.waitForTimeout(600);
    await typeText(p, text, true);
    await p.waitForTimeout(400);
    if (clean(await title.innerText()) === clean(text)) return;
  }
  throw new Error("제목이 제대로 입력되지 않았어요: " + (await title.innerText()).trim());
}

// 새 글 입력 (발행은 하지 않음)
async function write(p, post, { shot, discardDraft = false } = {}) {
  if (post.after) return editDraft(p, post, { shot });
  if (!post.title) throw new Error("post.json에 title이 필요해요.");
  const blogId = await needLogin(p, post.blogId);
  await p.goto(`https://blog.naver.com/${blogId}/postwrite`, { waitUntil: "load" });
  await p.locator(".se-section-documentTitle").first().waitFor({ timeout: 20000 });
  await p.waitForTimeout(3000);
  const pop = await popups(p);
  if (pop.length) {
    if (!discardDraft || !/작성\s*중/.test(pop.join(" "))) return { stopped: "화면에 안내창이 떠 있어요. 내용을 사용자에게 보여 주고 물어보세요.", popup: pop };
    await p.locator(".se-popup-button-cancel").first().click({ timeout: 5000 }); // 새 글로 시작
    await p.waitForTimeout(1000);
  }
  await closeHelp(p);
  const title = p.locator(".se-section-documentTitle").first();
  const body = p.locator(".se-section-text").first();
  if (!["", "제목"].includes(clean(await title.innerText()))) return { stopped: "이미 작성 중인 제목이 있어요. 덮어쓰지 않았어요." };
  await setTitle(p, post.title);
  await body.locator(".se-text-paragraph").first().click({ timeout: 5000 });
  await addBlocks(p, post.body);
  await checkBody(p, post.body);
  return summary(p, shot);
}

// 임시저장만 한다 (발행 버튼은 건드리지 않음). 안내 문구나 저장 개수 변화로 저장됐는지 확인한다.
async function save(p, post, { shot } = {}) {
  if (!/\/postwrite/.test(p.url())) throw new Error("새 글쓰기 화면이 아니에요. write를 먼저 실행하세요.");
  const blogId = new URL(p.url()).pathname.split("/")[1];
  if (blogId !== post.blogId) throw new Error(`열린 글쓰기 화면(${blogId})이 post.json의 blogId(${post.blogId})와 달라요. 저장하지 않았어요.`);
  const title = (await p.locator(".se-section-documentTitle").first().innerText()).trim();
  if (clean(title) !== clean(post.title)) throw new Error("화면의 제목이 post.json과 달라요. 저장하지 않았어요: " + title);
  await checkBody(p, post.body);
  const btn = p.locator('button[class*="save_btn"]').first();
  const label = (await btn.innerText()).trim();
  if (!/^저장/.test(label)) throw new Error("저장 버튼을 찾지 못했어요: " + label);
  const count = async () => (await p.locator('button[class*="save_count"]').allInnerTexts()).join("").trim();
  const before = await count();
  await btn.click({ timeout: 5000 });
  const toast = await p.getByText(/저장(이\s*)?(완료|되었)/).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
  await p.waitForTimeout(700); // 저장 개수는 조금 늦게 바뀐다
  const after = await count();
  if (shot) await p.screenshot({ path: shot, timeout: 15000 });
  if (!toast && before === after) return { stopped: "저장 버튼을 눌렀지만 저장됐는지 확인하지 못했어요. 캡처를 확인하세요.", before, after, popup: await popups(p), screenshot: shot };
  return { saved: true, title, countBefore: before, countAfter: after, screenshot: shot };
}

// 임시저장 목록에서 제목이 같은 글을 열고, after 문단 뒤에 body를 끼워 넣는다 (저장·발행 안 함)
async function editDraft(p, post, { shot } = {}) {
  const blogId = await needLogin(p, post.blogId);
  await p.goto(`https://blog.naver.com/${blogId}/postwrite`, { waitUntil: "load" });
  await p.locator(".se-section-documentTitle").first().waitFor({ timeout: 20000 });
  await p.waitForTimeout(3000);
  const pop = await popups(p);
  if (pop.length) return { stopped: "화면에 안내창이 떠 있어요.", popup: pop };
  await closeHelp(p);
  await p.locator('button[class*="save_count"]').first().click({ timeout: 5000 });
  await p.waitForTimeout(1500);
  const item = p.getByText(post.title, { exact: true }).filter({ visible: true });
  const n = await item.count();
  if (n !== 1) {
    if (shot) await p.screenshot({ path: shot, timeout: 15000 });
    return { stopped: `임시저장 목록에서 같은 제목의 글이 ${n}개예요.`, popup: await popups(p), screenshot: shot };
  }
  await item.click({ timeout: 5000 });
  await p.waitForTimeout(3000);
  const ask = await popups(p);
  if (clean(await p.locator(".se-section-documentTitle").first().innerText()) !== clean(post.title)) {
    if (shot) await p.screenshot({ path: shot, timeout: 15000 });
    return { stopped: "임시저장 글이 열리지 않았어요.", popup: ask, screenshot: shot };
  }
  return insert(p, post, { shot });
}

// 작성 중인 새 글에서 after와 똑같은 문단을 찾아 그 뒤에 글을 끼워 넣는다 (저장·발행 안 함)
async function insert(p, post, { shot } = {}) {
  if (!/\/postwrite/.test(p.url())) throw new Error("새 글쓰기 화면이 아니에요.");
  const blogId = new URL(p.url()).pathname.split("/")[1];
  if (blogId !== post.blogId) throw new Error(`열린 글쓰기 화면(${blogId})이 blogId(${post.blogId})와 달라요.`);
  if (!post.after || post.body.some((b) => typeof b !== "string")) throw new Error("after 문단과 글자만 있는 body가 필요해요.");
  const paras = p.locator(".se-section-text .se-text-paragraph");
  const all = async () => (await paras.allInnerTexts()).map(clean);
  const before = await all();
  const at = before.flatMap((t, i) => (t === clean(post.after) ? [i] : []));
  if (at.length !== 1) throw new Error(`after 문단이 ${at.length}개예요. 정확히 하나여야 해요.`);
  await toEnd(p, paras.nth(at[0]));
  for (const line of post.body) {
    await p.keyboard.press("Enter");
    await p.waitForTimeout(400);
    if (line) await typeText(p, line, true);
  }
  const want = [...before.slice(0, at[0] + 1), ...post.body.map(clean), ...before.slice(at[0] + 1)].join("\n");
  if ((await all()).join("\n") !== want) throw new Error("끼워 넣은 결과가 원고와 달라요. 저장하지 말고 화면을 확인하세요.");
  return summary(p, shot);
}

// 이미 발행한 글의 맨 끝에 내용 덧붙이기 (발행은 하지 않음)
async function append(p, logNo, post, { shot } = {}) {
  if (!/^\d+$/.test(logNo || "")) throw new Error("글 번호(logNo)는 숫자여야 해요.");
  const blogId = await needLogin(p, post.blogId);
  await p.goto(`https://blog.naver.com/${blogId}/postupdate?logNo=${logNo}`, { waitUntil: "load" });
  await p.locator(".se-section-documentTitle").first().waitFor({ timeout: 20000 });
  await p.waitForTimeout(3000);
  const pop = await popups(p);
  if (pop.length) return { stopped: "화면에 안내창이 떠 있어요.", popup: pop };
  await closeHelp(p);
  await toEnd(p);
  if (typeof post.body[0] === "string") await p.keyboard.press("Enter");
  await addBlocks(p, post.body);
  await checkBody(p, post.body);
  return summary(p, shot);
}

// 발행 설정 창을 열고 공개 범위·태그를 맞춘다 (아직 발행 전)
async function settings(p, post, { shot, keepVisibility = false } = {}) {
  if (!/\/(postwrite|postupdate)/.test(p.url())) throw new Error("글쓰기 화면이 아니에요. write나 append를 먼저 실행하세요.");
  if (!(await p.locator('button[class*="confirm_btn"]').count())) {
    await p.locator('button[class*="publish_btn"]').first().click({ timeout: 5000 });
    await p.locator('button[class*="confirm_btn"]').waitFor({ timeout: 10000 });
    await p.waitForTimeout(800);
  }
  if (!keepVisibility) await p.locator("label", { hasText: new RegExp(`^\\s*${post.visibility}\\s*$`) }).first().click({ timeout: 5000 });
  for (const t of post.tags) {
    const input = p.locator("#tag-input");
    await input.click({ timeout: 5000 });
    await p.keyboard.type(t, { delay: 20 });
    await p.keyboard.press("Enter");
    await p.waitForTimeout(300);
  }
  const checked = await p.locator("input:checked").evaluateAll((a) =>
    a.map((e) => document.querySelector(`label[for="${e.id}"]`)?.innerText.trim()).filter(Boolean));
  if (!keepVisibility && !checked.includes(post.visibility)) throw new Error("공개 범위가 원하는 값으로 바뀌지 않았어요: " + checked.join(", "));
  if (shot) await p.screenshot({ path: shot, timeout: 15000 });
  return { checked, screenshot: shot };
}

// 게시된 글을 다시 열어 확인
async function verify(p, blogId, logNo, { shot } = {}) {
  await p.goto(`https://blog.naver.com/PostView.naver?blogId=${blogId}&logNo=${logNo}`, { waitUntil: "load" });
  await p.waitForTimeout(2000);
  const imgs = p.locator(".se-main-container .se-image img");
  const n = await imgs.count();
  const broken = [];
  for (let i = 0; i < n; i++) {
    await imgs.nth(i).scrollIntoViewIfNeeded();
    // 큰 이미지는 흐린 미리보기 뒤에 늦게 뜨므로 최대 10초 기다린다.
    let ok = false;
    for (let t = 0; t < 20 && !ok; t++) {
      await p.waitForTimeout(500);
      ok = await imgs.nth(i).evaluate((e) => e.complete && e.naturalWidth > 1);
    }
    if (!ok) broken.push(i + 1);
  }
  if (shot) await p.screenshot({ path: shot, timeout: 15000 });
  return {
    url: `https://blog.naver.com/${blogId}/${logNo}`,
    title: (await p.locator(".se-title-text").allInnerTexts()).join(""),
    text: (await p.locator(".se-main-container").allInnerTexts()).join("\n").replace(/\u200b/g, "").replace(/\n{3,}/g, "\n\n"),
    images: n, brokenImages: broken, screenshot: shot,
  };
}

// 실제 발행. 한 번만 누르고, 끝났는지 주소로 확인한다.
async function publish(p, post, { shot, keepVisibility = false } = {}) {
  const s = await settings(p, { ...post, tags: [] }, { keepVisibility });
  const blogId = new URL(p.url()).pathname.split("/")[1];
  if (blogId !== post.blogId) throw new Error(`열린 글쓰기 화면(${blogId})이 post.json의 blogId(${post.blogId})와 달라요. 발행하지 않았어요.`);
  const oldLog = new URL(p.url()).searchParams.get("logNo");
  await p.locator('button[class*="confirm_btn"]').click({ timeout: 5000 });
  // 공개 범위를 바꾸면 한 번 더 묻는다. post.json에 적은 범위로 바꾸는 창일 때만 확인을 누른다.
  if (!keepVisibility && oldLog) {
    const ask = p.locator(".se-popup", { hasText: `${post.visibility}로 변경합니다` }).last();
    if (await ask.waitFor({ timeout: 4000 }).then(() => true, () => false))
      await ask.locator(".se-popup-button-confirm").click({ timeout: 5000 });
  }
  try {
    await p.waitForURL((u) => !/\/(postwrite|postupdate)/.test(u.pathname), { timeout: 30000 });
  } catch {
    return { stopped: "발행 버튼을 눌렀지만 완료를 확인하지 못했어요. 다시 누르지 말고 블로그에서 먼저 확인하세요.", popup: await popups(p) };
  }
  await p.waitForTimeout(2000);
  const logNo = oldLog || new URL(p.url()).searchParams.get("logNo") || (p.url().match(/\/(\d{6,})/) || [])[1];
  if (!logNo) return { published: true, warning: "글 번호를 못 찾았어요.", url: p.url() };
  return { published: true, settings: s.checked, ...(await verify(p, blogId, logNo, { shot })) };
}

module.exports = { status, loadPost, setTitle, checkBody, write, save, append, settings, publish, verify };
