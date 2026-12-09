// ========================================
// 클레이 미 – 백엔드 (Express, 단일 파일)
// ----------------------------------------
// - index.html 을 서빙하고, /api/generate 요청을 fal.ai nano-banana(edit) 로 중계한다.
// - FAL_KEY 는 환경변수 → 이 폴더 .env → 저장소 루트 .env 순서로 찾는다.
//   (키를 브라우저에 노출하지 않으려고 이 서버가 필요하다.)
// - 로컬: node server.js  /  Vercel: module.exports = app
// ========================================

// ── Module imports ───────────────────────────
const express = require('express');
const path = require('path');
const fs = require('fs');

// ── App init & config ────────────────────────
const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = 'fal-ai/nano-banana/edit';
const FAL_TIMEOUT_MS = 120 * 1000;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // base64 디코드 후 기준
const RATE_LIMIT = { windowMs: 60 * 1000, max: 6 }; // IP당 1분 6회 (요금 보호)

function readEnvFile(file, name) {
  try {
    const text = fs.readFileSync(file, 'utf8').replace(/﻿/g, '');
    let value = '';
    for (const line of text.split(/\r?\n/)) {
      const m = line.trim().match(new RegExp(`^${name}\\s*=\\s*(.*)$`));
      if (m) value = m[1].trim().replace(/^["']|["']$/g, '');
    }
    return value;
  } catch {
    return '';
  }
}

function loadFalKey() {
  if (process.env.FAL_KEY) return process.env.FAL_KEY.trim();
  return (
    readEnvFile(path.join(__dirname, '.env'), 'FAL_KEY') ||
    readEnvFile(path.join(__dirname, '..', '..', '.env'), 'FAL_KEY')
  );
}

const FAL_KEY = loadFalKey();

// ── Prompt 재료 ──────────────────────────────
const BASE_PROMPT =
  'Transform the person in this photo into a handcrafted claymation-style 3D character sculpted from soft modeling clay (plasticine). ' +
  'Keep the person clearly recognizable: same face shape, expression, hairstyle, hair color, skin tone, glasses and accessories, clothing and clothing colors, and pose. ' +
  'Rounded soft forms, matte clay surface with subtle fingerprints and sculpting tool marks, warm soft studio lighting, gentle shadows, shallow depth of field, ' +
  'looks like a high-quality 3D render of a stop-motion animation still. No text, no letters, no watermark.';

const STYLES = {
  classic: 'Cute handmade clay doll look, smooth rounded plasticine, cheerful and friendly.',
  stopmotion: 'Stop-motion animation puppet look with clearly visible thumbprints and sculpting marks, slightly imperfect handmade charm, miniature handcrafted set.',
  figure: 'Collectible toy figure look, polished semi-gloss clay surface, crisp sculpted details, clean product-photo lighting.',
  pastel: 'Kawaii pastel clay toy look, soft pastel color palette, dreamy and adorable.',
};

const BACKGROUNDS = {
  none: 'Keep a simplified, clay-sculpted version of the original background.',
  peach: 'Replace the background with a plain seamless soft peach (#ffd8c2) studio backdrop.',
  mint: 'Replace the background with a plain seamless soft mint green (#c8f0dc) studio backdrop.',
  sky: 'Replace the background with a plain seamless soft sky blue (#cfe4ff) studio backdrop.',
  lilac: 'Replace the background with a plain seamless soft lilac (#e6d6ff) studio backdrop.',
};

function strengthPrompt(n) {
  if (n <= 40) return 'Keep realistic proportions, staying very close to the original photo.';
  if (n <= 75) return 'Slightly stylized, cute proportions.';
  return 'Strongly stylized chibi proportions with a big head and small body.';
}

// ── In-memory data stores ────────────────────
const stats = { total: 0, succeeded: 0, failed: 0, startedAt: new Date().toISOString() };
const rateBuckets = new Map(); // ip → [timestamps]

// ── Middleware ───────────────────────────────
app.use(express.json({ limit: '10mb' }));

function rateLimit(req, res, next) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const recent = (rateBuckets.get(ip) || []).filter(t => now - t < RATE_LIMIT.windowMs);
  if (recent.length >= RATE_LIMIT.max) {
    return res.status(429).json({ success: false, message: '요청이 너무 많아요. 1분 뒤에 다시 시도해 주세요.' });
  }
  recent.push(now);
  rateBuckets.set(ip, recent);
  next();
}

// ── API routes: GET ──────────────────────────
app.get('/api/status', (_req, res) => {
  res.json({ success: true, data: { ai: Boolean(FAL_KEY), model: MODEL, stats } });
});

// ── API routes: POST ─────────────────────────
app.post('/api/generate', rateLimit, async (req, res) => {
  const { image, style = 'classic', background = 'none', strength = 70 } = req.body || {};

  // 입력 검증
  const m = typeof image === 'string' && image.match(/^data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return res.status(400).json({ success: false, message: 'image 는 PNG/JPG/WEBP data URL 이어야 해요.' });
  if (Buffer.byteLength(m[2], 'base64') > MAX_IMAGE_BYTES) {
    return res.status(400).json({ success: false, message: '사진이 너무 커요. 6MB 이하로 올려 주세요.' });
  }
  if (!STYLES[style]) return res.status(400).json({ success: false, message: '알 수 없는 스타일이에요.' });
  if (!BACKGROUNDS[background]) return res.status(400).json({ success: false, message: '알 수 없는 배경이에요.' });
  const n = Number(strength);
  if (!Number.isFinite(n) || n < 0 || n > 100) {
    return res.status(400).json({ success: false, message: 'strength 는 0~100 사이 숫자여야 해요.' });
  }
  if (!FAL_KEY) {
    return res.status(503).json({ success: false, message: '서버에 FAL_KEY 가 설정되지 않았어요.' });
  }

  stats.total++;
  const prompt = [BASE_PROMPT, STYLES[style], strengthPrompt(n), BACKGROUNDS[background]].join(' ');

  try {
    const falRes = await fetch(`https://fal.run/${MODEL}`, {
      method: 'POST',
      headers: { Authorization: `Key ${FAL_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, image_urls: [image], num_images: 1, output_format: 'png' }),
      signal: AbortSignal.timeout(FAL_TIMEOUT_MS),
    });
    if (!falRes.ok) {
      const detail = (await falRes.text()).slice(0, 300);
      console.error(`fal 오류 ${falRes.status}: ${detail}`);
      stats.failed++;
      const message = falRes.status === 401 || falRes.status === 403
        ? 'fal.ai 키가 올바르지 않거나 권한이 없어요.'
        : falRes.status === 422
          ? 'AI가 이 사진을 처리하지 못했어요. 다른 사진으로 시도해 주세요.'
          : 'AI 이미지 생성에 실패했어요. 잠시 후 다시 시도해 주세요.';
      return res.status(502).json({ success: false, message });
    }

    const json = await falRes.json();
    const url = json.images?.[0]?.url;
    if (!url) throw new Error('fal 응답에 이미지 주소가 없어요.');

    // 결과를 data URL 로 바꿔 돌려준다 → 브라우저에서 바로 저장·갤러리 가능
    const imgRes = await fetch(url, { signal: AbortSignal.timeout(30 * 1000) });
    if (!imgRes.ok) throw new Error(`결과 이미지 다운로드 실패 (${imgRes.status})`);
    const type = imgRes.headers.get('content-type') || 'image/png';
    const buf = Buffer.from(await imgRes.arrayBuffer());

    stats.succeeded++;
    res.json({
      success: true,
      data: { image: `data:${type};base64,${buf.toString('base64')}`, model: MODEL, description: json.description || '' },
    });
  } catch (err) {
    stats.failed++;
    console.error(err);
    const timedOut = err.name === 'TimeoutError' || err.name === 'AbortError';
    res.status(timedOut ? 504 : 500).json({
      success: false,
      message: timedOut ? 'AI 응답이 너무 오래 걸려요. 다시 시도해 주세요.' : 'AI 이미지 생성 중 오류가 났어요.',
    });
  }
});

// 알 수 없는 API 경로
app.use('/api', (_req, res) => {
  res.status(404).json({ success: false, message: 'API not found' });
});

// ── SPA fallback (Express 5 문법) ─────────────
// server.js·package.json 이 노출되지 않도록 정적 폴더 대신 index.html 만 보낸다.
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ── Error handler ────────────────────────────
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: '사진이 너무 커요.' });
  }
  console.error(err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// ── Startup & export ─────────────────────────
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(FAL_KEY ? `AI 모드: ${MODEL}` : 'FAL_KEY 없음 → 클라이언트는 데모 필터로 동작');
  });
}
module.exports = app;
