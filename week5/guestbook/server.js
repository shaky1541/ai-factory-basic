const express = require('express');
const fs = require('fs');
const path = require('path');

// ── Config ───────────────────────────────────
const app = express();
const PORT = process.env.PORT || 3010;
const DATA_PATH = path.join(__dirname, '데모데이터.txt');
const NAME_MAX = 12;
const MESSAGE_MAX = 150;
const COLORS = { yellow: '노랑', pink: '분홍', sky: '하늘', lime: '연두' };
const UNIT_MS = { 분: 60 * 1000, 시간: 60 * 60 * 1000, 일: 24 * 60 * 60 * 1000 };

// ── txt 읽기 ─────────────────────────────────
// "노랑 (yellow)", "노랑", "yellow" 모두 알아듣고, 모르는 색은 노랑으로 본다
function parseColor(text = '') {
  const found = Object.entries(COLORS).find(([id, label]) => text.includes(id) || text.includes(label));
  return found ? found[0] : 'yellow';
}

// "12분 전" 같은 글자를 실제 시각으로 바꾼다. 못 알아들으면 지금으로 본다
function parseTime(text = '', now) {
  const match = text.match(/(\d+)\s*(분|시간|일)\s*전/);
  return match ? now - Number(match[1]) * UNIT_MS[match[2]] : now;
}

// [1], [2] … 로 나뉜 메모를 읽는다. "내용:" 아래는 다음 번호 전까지 모두 본문이다
function parseEntries(raw) {
  const now = Date.now();
  const blocks = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').split(/^\[\d+\][ \t]*$/m).slice(1);

  return blocks.flatMap((block, index) => {
    const [head, ...rest] = block.split(/^내용:/m);
    const field = (label) => head.match(new RegExp(`^${label}:(.*)$`, 'm'))?.[1].trim();
    const name = field('이름');
    const message = rest.join('내용:').trim();
    if (!name || !message) {
      console.warn(`데모데이터.txt의 ${index + 1}번째 메모는 이름이나 내용이 없어 건너뜁니다.`);
      return [];
    }
    return [{
      id: index + 1,
      name,
      message,
      color: parseColor(field('메모지 색')),
      createdAt: parseTime(field('작성 시간'), now),
    }];
  });
}

// ── In-memory store ──────────────────────────
// 서버를 켤 때 txt를 한 번 읽는다. 이후 추가·삭제는 메모리에만 남고 txt는 바뀌지 않는다
let entries = parseEntries(fs.readFileSync(DATA_PATH, 'utf8'));
let nextId = Math.max(0, ...entries.map((entry) => entry.id)) + 1;

// ── Middleware ───────────────────────────────
app.use(express.json());

const fail = (res, status, message) => res.status(status).json({ success: false, message });
const cleanText = (value) => (typeof value === 'string' ? value.trim() : '');

// ── API routes ───────────────────────────────
app.get('/api/entries', (_req, res) => {
  res.json({ success: true, data: entries });
});

app.post('/api/entries', (req, res) => {
  const name = cleanText(req.body?.name);
  const message = cleanText(req.body?.message);
  const color = req.body?.color;
  if (!name || name.length > NAME_MAX) return fail(res, 400, `이름은 1~${NAME_MAX}자로 적어 주세요.`);
  if (!message || message.length > MESSAGE_MAX) return fail(res, 400, `남길 말은 1~${MESSAGE_MAX}자로 적어 주세요.`);
  if (!Object.keys(COLORS).includes(color)) return fail(res, 400, '메모지 색을 다시 골라 주세요.');

  const entry = { id: nextId++, name, message, color, createdAt: Date.now() };
  entries.unshift(entry);
  res.status(201).json({ success: true, data: entry });
});

// 이미 없는 메모여도 결과는 같으므로 성공으로 본다
app.delete('/api/entries/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return fail(res, 400, '잘못된 메모 번호예요.');
  entries = entries.filter((entry) => entry.id !== id);
  res.json({ success: true, data: { id } });
});

app.use('/api', (_req, res) => fail(res, 404, '없는 API 주소예요.'));

// ── Page ─────────────────────────────────────
// 폴더 전체가 아니라 index.html만 공개한다
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ── Error handler ────────────────────────────
app.use((err, _req, res, _next) => {
  if (err.status >= 400 && err.status < 500) return fail(res, err.status, '잘못된 요청이에요.');
  console.error(err);
  fail(res, 500, '서버에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.');
});

// Local: 서버 시작 / Vercel: app export
if (require.main === module) {
  app.listen(PORT, () => console.log(`메모 ${entries.length}개를 읽었어요. http://localhost:${PORT}`));
}
module.exports = app;
