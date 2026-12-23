const express = require('express');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

// ── Config ───────────────────────────────────
// 내 컴퓨터에서는 .env를 읽고, Vercel에서는 등록해 둔 환경변수를 쓴다
const ENV_PATH = path.join(__dirname, '.env');
if (fs.existsSync(ENV_PATH)) process.loadEnvFile(ENV_PATH);

const app = express();
const PORT = process.env.PORT || 3011;
const DATABASE_URL = (process.env.DATABASE_URL || '').trim();
const NAME_MAX = 12;
const MESSAGE_MAX = 150;
const COLORS = ['yellow', 'pink', 'sky', 'lime'];
const ID_MAX = 2147483647; // PostgreSQL integer의 최댓값

// ── Database ─────────────────────────────────
const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 5,
  connectionTimeoutMillis: 10000,
});
// 쉬고 있던 연결이 끊겨도 서버가 꺼지지 않게 한다
pool.on('error', (err) => console.error('DB 연결이 끊겼어요:', err.message));

// 테이블은 처음 한 번만 준비한다. 실패하면 다음 요청 때 다시 시도한다
// RLS를 켜 두어 Supabase의 공개 API로는 읽거나 쓸 수 없고, 이 서버로만 접근한다
let dbReady = null;
function initDB() {
  if (!DATABASE_URL) return Promise.reject(new Error('.env에 DATABASE_URL이 없어요.'));
  dbReady ??= pool.query(`
    CREATE TABLE IF NOT EXISTS guestbook_entries (
      id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      name text NOT NULL,
      message text NOT NULL,
      color text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    ALTER TABLE guestbook_entries ENABLE ROW LEVEL SECURITY;
  `).catch((err) => {
    dbReady = null;
    throw err;
  });
  return dbReady;
}

// DB의 한 줄을 화면이 쓰는 모양으로 바꾼다
const toEntry = ({ id, name, message, color, created_at }) =>
  ({ id, name, message, color, createdAt: created_at.getTime() });

// ── Middleware ───────────────────────────────
app.use(express.json());

const fail = (res, status, message) => res.status(status).json({ success: false, message });
// PostgreSQL은 \0 글자를 저장하지 못하므로 뺀다
const cleanName = (value) => (typeof value === 'string' ? value.replace(/\0/g, '').replace(/\s+/g, ' ').trim() : '');
const cleanMessage = (value) =>
  (typeof value === 'string' ? value.replace(/\0/g, '').replace(/\r\n|[\r\u2028\u2029]/g, '\n').trim() : '');

app.use('/api', async (_req, res, next) => {
  try {
    await initDB();
    next();
  } catch (err) {
    console.error('DB 준비 실패:', err.message);
    fail(res, 500, '데이터베이스에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
});

// ── API routes ───────────────────────────────
// Express 5는 async 라우트에서 난 오류를 아래 Error handler로 넘겨 준다
app.get('/api/entries', async (_req, res) => {
  const { rows } = await pool.query('SELECT * FROM guestbook_entries ORDER BY created_at DESC, id DESC');
  res.json({ success: true, data: rows.map(toEntry) });
});

app.post('/api/entries', async (req, res) => {
  const name = cleanName(req.body?.name);
  const message = cleanMessage(req.body?.message);
  const color = req.body?.color;
  if (!name || name.length > NAME_MAX) return fail(res, 400, `이름은 1~${NAME_MAX}자로 적어 주세요.`);
  if (!message || message.length > MESSAGE_MAX) return fail(res, 400, `남길 말은 1~${MESSAGE_MAX}자로 적어 주세요.`);
  if (!COLORS.includes(color)) return fail(res, 400, '메모지 색을 다시 골라 주세요.');

  const { rows } = await pool.query(
    'INSERT INTO guestbook_entries (name, message, color) VALUES ($1, $2, $3) RETURNING *',
    [name, message, color],
  );
  res.status(201).json({ success: true, data: toEntry(rows[0]) });
});

// 이미 없는 메모여도 결과는 같으므로 성공으로 본다
app.delete('/api/entries/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > ID_MAX) return fail(res, 400, '잘못된 메모 번호예요.');
  await pool.query('DELETE FROM guestbook_entries WHERE id = $1', [id]);
  res.json({ success: true, data: { id } });
});

app.use('/api', (_req, res) => fail(res, 404, '없는 API 주소예요.'));

// ── Page ─────────────────────────────────────
// .env가 새어 나가지 않게 폴더 전체가 아니라 index.html만 공개한다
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
  app.listen(PORT, () => console.log(`방명록(DB) 서버가 켜졌어요. http://localhost:${PORT}`));
}
module.exports = app;
