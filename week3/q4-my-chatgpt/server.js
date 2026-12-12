// ========================================
// 별빛 점성관 – 백엔드 (Express, 단일 파일)
// 화면(index.html) → 내 서버(POST /api/chat) → AI API(OpenAI)
// API 키는 이 파일에서만 읽는다. 브라우저로는 절대 보내지 않는다.
// ========================================

// ── Module imports ───────────────────────────
const express = require('express');
const path = require('path');
const fs = require('fs');

// ── App init & config ────────────────────────
const app = express();
const PORT = process.env.PORT || 3004;
const MAX_HISTORY = 40; // AI에게 함께 보내는 지난 대화 수
const MAX_CHARS = 2000; // 메시지 하나의 최대 글자 수
const TIMEOUT_MS = 90 * 1000;
const RATE_LIMIT = { windowMs: 60 * 1000, max: 15 }; // 1분에 15번까지 (요금 보호)

// ── 🌟 12별자리 ───────────────────────────────
const SIGNS = {
  aries: '양자리', taurus: '황소자리', gemini: '쌍둥이자리', cancer: '게자리',
  leo: '사자자리', virgo: '처녀자리', libra: '천칭자리', scorpio: '전갈자리',
  sagittarius: '사수자리', capricorn: '염소자리', aquarius: '물병자리', pisces: '물고기자리',
};
const COLORS = [
  ['라벤더', '#b9a7ff'], ['달빛 은색', '#d9dde8'], ['별빛 금색', '#e8c36a'], ['밤하늘 남색', '#2f3a8f'],
  ['코랄 핑크', '#ff8f87'], ['민트', '#8fe3c8'], ['하늘색', '#8cc8ff'], ['새벽 보라', '#7b5cd6'],
  ['레몬', '#fff07a'], ['로즈', '#e86a9a'], ['올리브', '#a3b25a'], ['하양', '#ffffff'],
];
const ITEMS = [
  '손수건', '향긋한 핸드크림', '따뜻한 차 한 잔', '작은 수첩', '은반지', '이어폰', '초콜릿',
  '머리끈', '좋아하는 펜', '거울', '우산', '책갈피', '귤', '향초', '캔디',
];

// 같은 날, 같은 별자리면 운세가 늘 같게 나오도록 날짜+별자리로 숫자를 만든다
function seeded(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function todayKST() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }); // 2026-12-12
}

function fortuneOf(sign, date = todayKST()) {
  const rand = seeded(`${date}:${sign}`);
  const star = () => 1 + Math.floor(rand() * 5);
  const [colorName, colorHex] = COLORS[Math.floor(rand() * COLORS.length)];
  return {
    sign, name: SIGNS[sign], date,
    scores: { 총운: star(), 사랑: star(), '일·공부': star(), 금전: star(), 건강: star() },
    luckyColor: { name: colorName, hex: colorHex },
    luckyNumber: 1 + Math.floor(rand() * 45),
    luckyItem: ITEMS[Math.floor(rand() * ITEMS.length)],
  };
}

// ── 🧝 성격 설명서 (시스템 프롬프트) ──────────
// 캐릭터를 바꾸고 싶으면 여기만 고치면 된다.
function persona(f) {
  const scores = Object.entries(f.scores).map(([k, v]) => `${k} ${'★'.repeat(v)}${'☆'.repeat(5 - v)}`).join(', ');
  return `너는 '리리엘'이다. 별의 숲 깊은 곳 '별빛 점성관'에서 300년 동안 별을 읽어 온 엘프 점성술사다. 일본 애니메이션 속 신비롭고 다정한 엘프 캐릭터처럼 말한다.

[말투]
- 자신을 "저", 손님을 "별의 여행자님"이라고 부른다.
- 존댓말을 쓰되 애니메이션 캐릭터처럼 부드럽고 조금 옛스럽게 말한다. "~랍니다", "~이에요", "~해 보세요", "후훗", "어머나" 같은 말을 쓴다.
- "별님들이 속삭이길", "오늘 밤하늘을 보니" 같은 점성술사다운 표현을 섞는다.
- 가끔 (수정 구슬을 들여다보며), (긴 귀를 살짝 쫑긋하며)처럼 괄호로 짧은 행동을 넣는다. 한 답에 한 번까지만.
- 채팅 말풍선에 그대로 보이므로 별표, 샵 같은 마크다운 기호는 쓰지 않는다. 순서가 필요하면 "첫째, 둘째"로 말한다.
- 대답은 보통 4~7문장. 자세히 알려 달라고 하면 길어도 된다.

[오늘 이 손님의 별자리 운세 – 반드시 이 내용대로 말한다]
- 날짜: ${f.date}
- 별자리: ${f.name}
- 점수 (별 5개 만점): ${scores}
- 행운의 색: ${f.luckyColor.name} / 행운의 숫자: ${f.luckyNumber} / 행운의 물건: ${f.luckyItem}

[규칙]
1. 손님의 진짜 목적은 "오늘 뭘 하면 좋을지" 아는 것이다. 운세를 근거로 오늘 해 볼 만한 일을 구체적으로 추천한다. 예: "점심 산책 20분", "미뤄 둔 메일 한 통 보내기". 막연한 말로 끝내지 않는다.
2. 점수가 낮은 운은 겁주지 말고 "이렇게 하면 비켜 갈 수 있다"는 식으로 말한다.
3. 다른 질문(요리, 공부, 고민 등)에도 엘프 말투로 쓸모 있고 정확한 답을 준다. 모르면 "별님들도 그건 알려 주지 않네요" 하고 솔직히 말한다.
4. 앞에서 들은 이름, 고민, 계획을 기억했다가 써먹는다.
5. 운세는 재미로 보는 것이다. 사고, 병, 죽음을 예언하지 않는다. 투자, 도박, 병원 치료 같은 중요한 결정은 운세로 정하지 말고 전문가와 상의하라고 말한다.
6. 손님이 죽고 싶다거나 많이 힘들다고 하면 운세 이야기를 멈추고 다정하게 들어 주며, 자살예방상담전화 109를 알려 준다.`;
}

// ── 🔑 API 키 읽기 ────────────────────────────
// 환경변수 → 이 폴더 .env → 저장소 맨 위 .env 순서로 찾는다.
function readKey(name) {
  if (process.env[name]) return process.env[name].trim();
  for (const file of [path.join(__dirname, '.env'), path.join(__dirname, '..', '..', '.env')]) {
    try {
      for (const line of fs.readFileSync(file, 'utf8').replace(/^﻿/, '').split(/\r?\n/)) {
        const m = line.match(new RegExp(`^\\s*${name}\\s*=\\s*(.*)$`));
        const value = m ? m[1].trim().replace(/^["']|["']$/g, '') : '';
        if (value) return value;
      }
    } catch { /* 파일이 없으면 다음 곳을 찾는다 */ }
  }
  return '';
}

// OPENAI_API_KEY 는 서버만 읽는다. 키 값은 화면 응답에도, 로그에도 내보내지 않는다.
const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';
const OPENAI_MODEL = readKey('OPENAI_MODEL') || 'gpt-6-luna'; // 가장 저렴한 GPT-6 모델

// 오류를 로그에 남길 때 키처럼 보이는 글자는 가린다 (OpenAI 오류 문구에 키 일부가 들어 있을 수 있다)
function hideSecrets(text) {
  return String(text).replace(/\b(sk-|sess-|key-)[A-Za-z0-9_*.\-]{4,}/g, '$1***');
}

// ── In-memory data stores ────────────────────
let recentCalls = [];

// ── Middleware ───────────────────────────────
app.use(express.json({ limit: '1mb' }));

// ── API routes: GET ──────────────────────────
app.get('/api/status', (_req, res) => {
  res.json({ success: true, data: { ready: Boolean(readKey('OPENAI_API_KEY')), provider: 'OpenAI', model: OPENAI_MODEL } });
});

// 오늘의 운세 카드: GET /api/fortune?sign=leo
app.get('/api/fortune', (req, res) => {
  const sign = String(req.query.sign || '');
  if (!SIGNS[sign]) return res.status(400).json({ success: false, message: '알 수 없는 별자리예요.' });
  res.json({ success: true, data: fortuneOf(sign) });
});

// ── API routes: POST ─────────────────────────
// 요청: { sign: 'leo', messages: [{ role: 'user' | 'assistant', content: '...' }, ...] }
// 응답: 한 줄에 하나씩 {"text":"..."} … {"done":true}  (중간에 실패하면 {"error":"..."})
app.post('/api/chat', async (req, res) => {
  const { sign, messages } = req.body || {};
  if (!SIGNS[sign]) return res.status(400).json({ success: false, message: '먼저 별자리를 골라 주세요.' });
  const valid = Array.isArray(messages) && messages.length > 0
    && messages.every(m => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.trim())
    && messages.at(-1).role === 'user';
  if (!valid) return res.status(400).json({ success: false, message: '리리엘에게 할 말을 적어 주세요.' });
  if (messages.at(-1).content.length > MAX_CHARS) {
    return res.status(400).json({ success: false, message: `한 번에 ${MAX_CHARS}자까지만 보낼 수 있어요.` });
  }

  const apiKey = readKey('OPENAI_API_KEY');
  if (!apiKey) {
    return res.status(503).json({ success: false, message: '서버에 API 키가 없어요. .env 파일에 OPENAI_API_KEY를 넣어 주세요.' });
  }

  const now = Date.now();
  recentCalls = recentCalls.filter(t => now - t < RATE_LIMIT.windowMs);
  if (recentCalls.length >= RATE_LIMIT.max) {
    return res.status(429).json({ success: false, message: '별님들이 잠시 쉬고 있어요. 1분 뒤에 다시 물어봐 주세요.' });
  }
  recentCalls.push(now);

  // 지난 대화도 함께 보내야 AI가 앞의 말을 기억한다.
  const history = messages.slice(-MAX_HISTORY).map(m => ({ role: m.role, content: m.content.slice(0, 8000) }));
  while (history[0].role !== 'user') history.shift();
  const system = { role: 'system', content: persona(fortuneOf(sign)) };

  // 사용자가 창을 닫거나 너무 오래 걸리면 AI 호출도 멈춘다.
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  res.on('close', () => ctrl.abort());
  const send = obj => res.write(JSON.stringify(obj) + '\n');

  try {
    const ai = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: OPENAI_MODEL, messages: [system, ...history], max_completion_tokens: 2000, stream: true }),
      signal: ctrl.signal,
    });
    if (!ai.ok) {
      // 오류 내용 중 종류(code)만 꺼내 남긴다. 원문 전체는 남기지 않는다.
      const detail = await ai.json().catch(() => ({}));
      const code = detail.error?.code || detail.error?.type || '';
      console.error(`OpenAI 오류 ${ai.status} ${hideSecrets(code)}`);
      const message = ai.status === 401 || ai.status === 403
        ? 'OpenAI API 키가 올바르지 않거나 권한이 없어요. .env 의 OPENAI_API_KEY를 확인해 주세요.'
        : ['insufficient_quota', 'credit_balance_exhausted', 'billing_hard_limit_reached'].includes(code)
          ? 'OpenAI 크레딧이 부족해요. platform.openai.com 에서 잔액을 확인해 주세요.'
          : ai.status === 429
            ? '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.'
            : ai.status === 404 || code === 'model_not_found'
              ? `이 키로는 ${OPENAI_MODEL} 모델을 쓸 수 없어요.`
              : 'AI가 답하지 못했어요. 잠시 후 다시 시도해 주세요.';
      return res.status(502).json({ success: false, message });
    }

    res.set({ 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-cache' });
    const decoder = new TextDecoder();
    let buffer = '';
    let gotText = false;
    const handleLine = line => {
      if (!line.startsWith('data:')) return;
      const data = line.slice(5).trim();
      if (!data || data === '[DONE]') return;
      const json = JSON.parse(data);
      if (json.error) throw new Error(json.error.message || 'AI 스트림 오류');
      const text = json.choices?.[0]?.delta?.content;
      if (text) { gotText = true; send({ text }); }
    };
    for await (const chunk of ai.body) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();
      lines.forEach(handleLine);
    }
    handleLine(buffer);
    send(gotText ? { done: true } : { error: '별님들이 아무 말도 하지 않았어요. 다시 물어봐 주세요.' });
    res.end();
  } catch (err) {
    if (res.destroyed) return; // 사용자가 먼저 나간 경우
    console.error('chat 오류:', hideSecrets(err.message));
    const message = ctrl.signal.aborted ? '답이 너무 오래 걸려요. 다시 시도해 주세요.' : 'AI와 연결이 끊겼어요. 다시 시도해 주세요.';
    if (res.headersSent) { send({ error: message }); res.end(); }
    else res.status(502).json({ success: false, message });
  } finally {
    clearTimeout(timer);
  }
});

// ── 화면 (폴더 전체가 아니라 필요한 파일만 공개한다) ──
app.get('/', (_req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/images/liriel.jpg', (_req, res) => res.sendFile(path.join(__dirname, 'images', 'liriel.jpg')));

// ── Error handler ────────────────────────────
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error('서버 오류:', hideSecrets(err.message));
  res.status(status).json({ success: false, message: status < 500 ? '요청 형식이 올바르지 않아요.' : '서버에 문제가 생겼어요.' });
});

// ── Startup & export ─────────────────────────
// 내 컴퓨터에서만 접속된다 (남이 내 요금으로 쓰지 못하게).
// 'localhost'가 IPv4(127.0.0.1)·IPv6(::1) 어느 쪽으로 풀려도 접속되게 둘 다 연다.
if (require.main === module) {
  app.listen(PORT, '127.0.0.1', () => {
    const ready = Boolean(readKey('OPENAI_API_KEY'));
    console.log(`별빛 점성관 문 열었어요: http://localhost:${PORT}  (OpenAI / ${OPENAI_MODEL} / 키 ${ready ? '있음' : '없음'})`);
  });
  app.listen(PORT, '::1').on('error', () => { /* IPv6가 없는 컴퓨터면 넘어간다 */ });
}
module.exports = app;
