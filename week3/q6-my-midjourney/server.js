// ========================================
// 꿈 미술관 – 나만의 미드저니 서버 (Express, 단일 파일)
// ----------------------------------------
// 화면(index.html) → 이 서버 → fal.ai 순서로 부른다.
// FAL_KEY 는 이 서버만 읽고, 화면에는 절대 보내지 않는다.
//   GET  /api/styles   스타일 버튼 목록
//   GET  /api/gallery  지금까지 만든 그림 목록 (최신순)
//   POST /api/imagine  { prompt, style?, ratio? } → 그림 1장 생성
// ========================================

// ── Module imports ───────────────────────────
const express = require('express');
const path = require('path');
const fs = require('fs');

// ── App init & config ────────────────────────
const app = express();
const PORT = process.env.PORT || 3006;
const MODEL = 'fal-ai/nano-banana';
const IMAGE_DIR = path.join(__dirname, 'images');
const GALLERY_FILE = path.join(IMAGE_DIR, 'gallery.json');
const MAX_PROMPT = 1000;
const RATIOS = ['1:1', '3:4', '16:9'];

// 스타일 버튼: label 은 버튼 글자, text 는 프롬프트 뒤에 붙는 문구
const STYLES = [
  { id: 'oil', label: '유화', text: '두꺼운 붓 터치가 살아 있는 유화, 캔버스 질감과 깊고 풍부한 색감' },
  { id: 'watercolor', label: '수채화', text: '맑게 번지는 수채화, 종이 결과 물 자국이 보이는 부드러운 색감' },
  { id: 'picasso', label: '피카소', text: '피카소풍 입체파 회화, 여러 시점에서 본 얼굴과 사물을 조각내어 겹친 대담한 색면과 굵은 윤곽선' },
  { id: 'sketch', label: '스케치', text: '연필 스케치, 거친 선과 섬세한 명암' },
  { id: 'najeon', label: '나전칠기', text: '검은 옻칠 바탕에 자개 조각을 이어 붙인 한국 전통 나전칠기, 무지갯빛 자개 광택' },
  { id: 'minhwa', label: '민화', text: '조선 시대 민화풍, 한지 위 오방색 채색과 해학적인 표현' },
  { id: 'hanji', label: '한지 인형', text: '겹겹이 찢어 붙인 한지로 만든 종이 인형 디오라마, 한지 섬유 질감' },
  { id: 'film', label: '필름 사진', text: '오래된 35mm 필름 사진, 거친 입자와 바랜 색, 은은한 빛샘' },
];

function readEnvFile(file, name) {
  try {
    for (const line of fs.readFileSync(file, 'utf8').replace(/\uFEFF/g, '').split(/\r?\n/)) {
      const m = line.trim().match(new RegExp(`^${name}\\s*=\\s*(.*)$`));
      if (m) return m[1].trim().replace(/^["']|["']$/g, '');
    }
  } catch { /* 파일이 없으면 다음 위치를 본다 */ }
  return '';
}

const FAL_KEY =
  (process.env.FAL_KEY || '').trim() ||
  readEnvFile(path.join(__dirname, '.env'), 'FAL_KEY') ||
  readEnvFile(path.join(__dirname, '..', '..', '.env'), 'FAL_KEY');

// ── Data store (images/gallery.json 에 저장 → 서버를 껐다 켜도 남는다) ──
fs.mkdirSync(IMAGE_DIR, { recursive: true });
let gallery = [];
if (fs.existsSync(GALLERY_FILE)) gallery = JSON.parse(fs.readFileSync(GALLERY_FILE, 'utf8'));

function saveGallery(next) {
  const tmp = GALLERY_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n');
  fs.renameSync(tmp, GALLERY_FILE);
  gallery = next;
}

let busy = false; // 한 번에 한 장만 (실수로 여러 장 과금되는 것 방지)

// ── Middleware ───────────────────────────────
app.use(express.json({ limit: '20kb' }));
app.use('/images', express.static(IMAGE_DIR));

// ── API routes: GET ──────────────────────────
app.get('/api/styles', (_req, res) => {
  res.json({ success: true, data: STYLES });
});

app.get('/api/gallery', (_req, res) => {
  res.json({ success: true, data: [...gallery].reverse() });
});

// ── API routes: POST ─────────────────────────
app.post('/api/imagine', async (req, res) => {
  const { prompt, style = '', ratio = '1:1' } = req.body || {};
  const fail = (status, message) => res.status(status).json({ success: false, message });

  if (typeof prompt !== 'string' || !prompt.trim()) return fail(400, '어떤 그림인지 프롬프트를 적어 주세요.');
  if (prompt.length > MAX_PROMPT) return fail(400, `프롬프트는 ${MAX_PROMPT}자까지 쓸 수 있어요.`);
  const picked = STYLES.find(s => s.id === style);
  if (style && !picked) return fail(400, '없는 스타일이에요.');
  if (!RATIOS.includes(ratio)) return fail(400, '없는 비율이에요.');
  if (!FAL_KEY) return fail(503, '서버에 FAL_KEY가 없어요. .env 파일을 확인해 주세요.');
  if (busy) return fail(409, '다른 그림을 만드는 중이에요. 끝난 뒤에 다시 눌러 주세요.');

  busy = true;
  const fullPrompt = picked ? `${prompt.trim()}, ${picked.text}` : prompt.trim();
  try {
    // nano-banana 는 가끔 그림 대신 글로만 답한다(422) → 그림을 분명히 요청하고 최대 3번 시도
    let url = '';
    for (let attempt = 1; attempt <= 3 && !url; attempt++) {
      const falRes = await fetch(`https://fal.run/${MODEL}`, {
        method: 'POST',
        headers: { Authorization: `Key ${FAL_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Generate an image (no text reply): ${fullPrompt}`,
          num_images: 1, aspect_ratio: ratio, output_format: 'jpeg',
        }),
        signal: AbortSignal.timeout(120_000),
      });
      if (falRes.ok) {
        url = (await falRes.json()).images?.[0]?.url || '';
        continue;
      }
      console.error(`fal 오류 ${falRes.status} (시도 ${attempt}): ${(await falRes.text()).slice(0, 120)}`);
      if (falRes.status === 401 || falRes.status === 403) return fail(502, 'fal 키가 맞지 않거나 잔액이 부족해요.');
      if (falRes.status !== 422) return fail(502, '그림을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    }
    if (!url) return fail(502, 'AI가 세 번 시도했지만 그림을 만들지 못했어요. 문장을 조금 바꿔 보세요.');

    const imgRes = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!imgRes.ok) throw new Error(`그림 내려받기 실패 (${imgRes.status})`);

    const no = (gallery.at(-1)?.no || 0) + 1;
    const file = `${String(no).padStart(3, '0')}.jpg`;
    fs.writeFileSync(path.join(IMAGE_DIR, file), Buffer.from(await imgRes.arrayBuffer()));
    const item = {
      no, image: `/images/${file}`, prompt: prompt.trim(), style, styleLabel: picked?.label || '',
      fullPrompt, ratio, createdAt: new Date().toISOString(),
    };
    saveGallery([...gallery, item]);
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    console.error(err);
    fail(500, err.name === 'TimeoutError' ? '너무 오래 걸려서 멈췄어요. 다시 시도해 주세요.' : '그림을 만들다 오류가 났어요. 다시 시도해 주세요.');
  } finally {
    busy = false;
  }
});

app.use('/api', (_req, res) => res.status(404).json({ success: false, message: '없는 API예요.' }));

// ── 화면 (Express 5 문법) ─────────────────────
// 폴더 전체를 공개하지 않고 index.html 만 보낸다.
app.get('/{*splat}', (_req, res) => res.sendFile(path.join(__dirname, 'index.html')));

// ── Error handler ────────────────────────────
app.use((err, _req, res, _next) => {
  console.error(err.message);
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  res.status(status).json({ success: false, message: status < 500 ? '요청을 이해하지 못했어요.' : '서버 오류가 났어요.' });
});

// ── Startup & export ─────────────────────────
// 127.0.0.1 로만 연다 → 같은 와이파이의 다른 사람이 내 요금으로 못 만들게
if (require.main === module) {
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`꿈 미술관: http://localhost:${PORT}`);
    console.log(FAL_KEY ? `AI 모델: ${MODEL}` : 'FAL_KEY 없음 → 그림을 만들 수 없어요');
  });
}
module.exports = app;
