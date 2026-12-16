const express = require('express');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

// ── Config ───────────────────────────────────
// 로컬은 .env에서, 배포 환경은 환경변수에서 DATABASE_URL을 읽는다
const ENV_PATH = path.join(__dirname, '.env');
if (fs.existsSync(ENV_PATH)) process.loadEnvFile(ENV_PATH);

const app = express();
const PORT = process.env.PORT || 3008;
const MAX_TEXT_LENGTH = 200;

// ── Database ─────────────────────────────────
const pool = new Pool({
  connectionString: (process.env.DATABASE_URL || '').trim(),
  ssl: { rejectUnauthorized: false },
  max: 5,
  idleTimeoutMillis: 300000, // DB가 멀어 새 연결이 느리므로 5분간 유지한다
  connectionTimeoutMillis: 10000,
});
// 쉬고 있던 연결이 끊겨도 서버가 꺼지지 않게 한다
pool.on('error', (err) => console.error('DB 연결 끊김:', err.message));

let dbReady = null;
function initDB() {
  // RLS를 켜고 정책을 두지 않아, Supabase 공개 API로는 접근할 수 없고 이 서버만 쓸 수 있다
  dbReady ??= pool
    .query(`
      CREATE TABLE IF NOT EXISTS todos (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        text TEXT NOT NULL,
        done BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      ALTER TABLE todos ENABLE ROW LEVEL SECURITY;
    `)
    .catch((err) => {
      dbReady = null; // 다음 요청에서 다시 시도
      throw err;
    });
  return dbReady;
}

// ── Middleware ───────────────────────────────
app.use(express.json());
app.use('/api', async (_req, _res, next) => {
  await initDB();
  next();
});

// ── Validation ───────────────────────────────
function parseText(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  return text && text.length <= MAX_TEXT_LENGTH ? text : null;
}

const TEXT_ERROR = `할 일은 1~${MAX_TEXT_LENGTH}자로 입력해주세요.`;
const fail = (res, status, message) => res.status(status).json({ success: false, message });

app.param('id', (_req, res, next, id) => {
  if (!/^\d{1,18}$/.test(id)) return fail(res, 400, '잘못된 할 일 번호예요.');
  next();
});

// ── API routes ───────────────────────────────
// Express 5는 async 핸들러의 에러를 아래 에러 핸들러로 자동 전달한다
app.get('/api/todos', async (_req, res) => {
  const { rows } = await pool.query('SELECT id, text, done FROM todos ORDER BY id DESC');
  res.json({ success: true, data: rows });
});

app.post('/api/todos', async (req, res) => {
  const text = parseText(req.body?.text);
  if (!text) return fail(res, 400, TEXT_ERROR);
  const { rows } = await pool.query(
    'INSERT INTO todos (text) VALUES ($1) RETURNING id, text, done',
    [text]
  );
  res.status(201).json({ success: true, data: rows[0] });
});

// text와 done 중 보낸 값만 바꾼다
app.patch('/api/todos/:id', async (req, res) => {
  const { text: rawText, done } = req.body || {};
  if (rawText === undefined && done === undefined) return fail(res, 400, '수정할 내용이 없어요.');
  const text = rawText === undefined ? null : parseText(rawText);
  if (rawText !== undefined && !text) return fail(res, 400, TEXT_ERROR);
  if (done !== undefined && typeof done !== 'boolean') return fail(res, 400, '완료 여부가 올바르지 않아요.');

  const { rows } = await pool.query(
    `UPDATE todos SET text = COALESCE($2, text), done = COALESCE($3, done)
     WHERE id = $1 RETURNING id, text, done`,
    [req.params.id, text, done ?? null]
  );
  if (!rows.length) return fail(res, 404, '이미 삭제된 할 일이에요.');
  res.json({ success: true, data: rows[0] });
});

// 완료한 일 모두 삭제
app.delete('/api/todos', async (req, res) => {
  if (req.query.done !== 'true') return fail(res, 400, '완료한 일만 한 번에 지울 수 있어요.');
  const { rows } = await pool.query('DELETE FROM todos WHERE done RETURNING id');
  res.json({ success: true, data: rows });
});

// 이미 없는 항목이어도 결과는 같으므로 성공으로 본다
app.delete('/api/todos/:id', async (req, res) => {
  await pool.query('DELETE FROM todos WHERE id = $1', [req.params.id]);
  res.json({ success: true, data: { id: req.params.id } });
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
  fail(res, 500, '서버나 DB에 문제가 생겼어요. 잠시 후 다시 시도해주세요.');
});

// Local: 서버 시작 / Vercel: app export
if (require.main === module) {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}
module.exports = app;
