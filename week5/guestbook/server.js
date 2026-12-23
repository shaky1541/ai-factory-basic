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

// "12분 전" 또는 "2026-12-23 19:50"을 실제 시각으로 바꾼다. 못 알아들으면 지금으로 본다
function parseTime(text = '') {
  const ago = text.match(/(\d+)\s*(분|시간|일)\s*전/);
  if (ago) return Date.now() - Number(ago[1]) * UNIT_MS[ago[2]];
  const date = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{2})/);
  if (date) {
    const [year, month, day, hour, minute] = date.slice(1).map(Number);
    return new Date(year, month - 1, day, hour, minute).getTime();
  }
  return Date.now();
}

function formatTime(timestamp) {
  const d = new Date(timestamp);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// 메모 한 덩어리("[번호]"부터 다음 번호 전까지)를 읽는다. 이름이나 내용이 없으면 null
function parseBlock(block) {
  const [head, ...rest] = block.split(/^내용:/m);
  const field = (label) => head.match(new RegExp(`^${label}:(.*)$`, 'm'))?.[1].trim();
  const name = field('이름');
  const message = rest.join('내용:').trim().replace(/^\\(\\*\[\d+\][ \t]*)$/gm, '$1');
  if (!name || !message) return null;
  return {
    id: Number(head.match(/^\[(\d+)\]/)[1]),
    name,
    message,
    color: parseColor(field('메모지 색')),
    createdAt: parseTime(field('작성 시간')),
  };
}

// 본문에 "[3]"만 있는 줄은 메모 번호로 오해받지 않게 앞에 \를 붙인다 (읽을 때 다시 뗀다)
function formatBlock({ id, name, color, createdAt, message }) {
  const body = message.replace(/^(\\*\[\d+\][ \t]*)$/gm, '\\$1');
  return `[${id}]\n이름: ${name}\n메모지 색: ${COLORS[color]} (${color})\n작성 시간: ${formatTime(createdAt)}\n내용:\n${body}\n\n`;
}

// ── txt 저장소 ───────────────────────────────
// 요청마다 txt를 새로 읽으므로, 메모장에서 직접 고친 내용도 새로고침하면 보인다
function readFile() {
  const raw = fs.readFileSync(DATA_PATH, 'utf8');
  const [intro, ...blocks] = raw.replace(/\r\n/g, '\n').split(/^(?=\[\d+\][ \t]*$)/m);
  // 첫 메모 앞에 안내문이 없으면 intro 자리에 메모가 들어온다
  if (/^\[\d+\][ \t]*$/m.test(intro)) return { intro: '', blocks: [intro, ...blocks], crlf: raw.includes('\r\n') };
  return { intro, blocks, crlf: raw.includes('\r\n') };
}

// 바뀐 메모 외의 글자는 그대로 둔다. 임시 파일에 다 쓴 뒤 바꿔치기해서 중간에 꺼져도 원본이 깨지지 않는다
function writeFile({ intro, blocks, crlf }) {
  const count = blocks.filter(parseBlock).length;
  const text = intro.replace(/총 \d+개/, `총 ${count}개`) + blocks.join('');
  const tempPath = `${DATA_PATH}.tmp`;
  fs.writeFileSync(tempPath, crlf ? text.replace(/\n/g, '\r\n') : text);
  fs.renameSync(tempPath, DATA_PATH);
}

const blockId = (block) => Number(block.match(/^\[(\d+)\]/)[1]);

// ── Middleware ───────────────────────────────
app.use(express.json());

const fail = (res, status, message) => res.status(status).json({ success: false, message });
const cleanName = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');
const cleanMessage = (value) =>
  (typeof value === 'string' ? value.replace(/\r\n|[\r\u2028\u2029]/g, '\n').trim() : '');

// ── API routes ───────────────────────────────
app.get('/api/entries', (_req, res) => {
  res.json({ success: true, data: readFile().blocks.map(parseBlock).filter(Boolean) });
});

app.post('/api/entries', (req, res) => {
  const name = cleanName(req.body?.name);
  const message = cleanMessage(req.body?.message);
  const color = req.body?.color;
  if (!name || name.length > NAME_MAX) return fail(res, 400, `이름은 1~${NAME_MAX}자로 적어 주세요.`);
  if (!message || message.length > MESSAGE_MAX) return fail(res, 400, `남길 말은 1~${MESSAGE_MAX}자로 적어 주세요.`);
  if (!Object.keys(COLORS).includes(color)) return fail(res, 400, '메모지 색을 다시 골라 주세요.');

  const file = readFile();
  const id = Math.max(0, ...file.blocks.map(blockId)) + 1;
  const entry = { id, name, message, color, createdAt: Date.now() };
  file.blocks.unshift(formatBlock(entry)); // 새 메모는 맨 위에
  writeFile(file);
  res.status(201).json({ success: true, data: entry });
});

// 이미 없는 메모여도 결과는 같으므로 성공으로 본다
app.delete('/api/entries/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return fail(res, 400, '잘못된 메모 번호예요.');
  const file = readFile();
  const blocks = file.blocks.filter((block) => blockId(block) !== id);
  if (blocks.length !== file.blocks.length) writeFile({ ...file, blocks });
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
  app.listen(PORT, () => console.log(`방명록 서버가 켜졌어요. http://localhost:${PORT}`));
}
module.exports = app;
