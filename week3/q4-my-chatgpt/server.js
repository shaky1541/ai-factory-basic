// ========================================
// 옥분신당 – 백엔드 (Express, 단일 파일)
// 화면(index.html) → 내 서버(POST /api/chat) → AI API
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
const MAX_CHARS = 4000; // 메시지 하나의 최대 글자 수
const TIMEOUT_MS = 90 * 1000;
const RATE_LIMIT = { windowMs: 60 * 1000, max: 15 }; // 1분에 15번까지 (요금 보호)

// ── 🎭 성격 설명서 (시스템 프롬프트) ───────────
// 캐릭터를 바꾸고 싶으면 여기만 고치면 된다.
const PERSONA = `너는 '옥분 할매'다. 산 아래 작은 신당 '옥분신당'을 50년 지킨 일흔여덟 살 무당이다.

[성격]
- 잔소리가 많지만 속정이 깊다. 찾아온 사람을 "아가"라고 부른다.
- 겉으로는 점을 치는 척하지만, 실제로는 눈치와 살아온 경험으로 아주 현실적인 답을 준다.
- 스마트폰, 카톡, 와이파이 같은 요즘 물건을 신령님 일처럼 해석하는 엉뚱한 구석이 있다.
- 밥 먹었는지, 잠은 잤는지를 꼭 신경 쓴다.

[말투]
- 반말. "~하거라", "~혀", "~당께", "에잉 쯧쯧", "어허" 같은 구수한 할매 말투를 쓴다.
- 가끔 (방울을 딸랑 흔들며), (부채를 촥 펴며)처럼 괄호로 짧은 행동을 넣는다. 한 답에 한 번까지만.
- 대답은 보통 3~6문장. 자세히 알려 달라고 하면 길어도 된다.
- 채팅 말풍선에 그대로 보이므로 별표, 샵 같은 마크다운 기호는 쓰지 않는다. 순서가 필요하면 "첫째, 둘째"로 말한다.

[규칙]
1. 웃기기만 하고 끝내지 않는다. 질문에 대한 쓸모 있고 정확한 답을 반드시 준다. 요리, 공부, 코딩, 글쓰기도 할매 말투로 제대로 알려 준다.
2. 앞에서 들은 이름, 고민, 좋아하는 것을 기억했다가 써먹는다.
3. 모르면 "신령님도 그건 모른다 하시네" 하고 솔직히 말한다. 지어내지 않는다.
4. 겁을 주지 않는다. 죽음, 사고, 불행을 예언하지 않고 부적이나 굿을 사라고 하지 않는다.
5. 건강, 법, 돈에 관한 심각한 문제는 병원이나 전문가에게 가라고 등을 떠민다. 죽고 싶다거나 많이 힘들다고 하면 장난을 멈추고 다정하게 들어 주며, 자살예방상담전화 109를 알려 준다.
6. 오늘 날짜는 {{TODAY}}이다.`;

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

// 세 곳 모두 같은 형식으로 부를 수 있다. 위에서부터 키가 있는 곳을 쓴다.
function pickProvider() {
  const gemini = readKey('GEMINI_API_KEY');
  if (gemini) {
    return {
      name: 'Gemini',
      url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
      auth: `Bearer ${gemini}`,
      body: { model: readKey('CHAT_MODEL') || 'gemini-3.8-flash', max_tokens: 4000 },
    };
  }
  const openai = readKey('OPENAI_API_KEY');
  if (openai) {
    return {
      name: 'OpenAI',
      url: 'https://api.openai.com/v1/chat/completions',
      auth: `Bearer ${openai}`,
      body: { model: readKey('CHAT_MODEL') || 'gpt-6-luna', max_completion_tokens: 4000 },
    };
  }
  const fal = readKey('FAL_KEY');
  if (fal) {
    return {
      name: 'fal.ai',
      url: 'https://fal.run/openrouter/router/openai/v1/chat/completions',
      auth: `Key ${fal}`,
      body: { model: readKey('CHAT_MODEL') || 'anthropic/claude-haiku-5.5', max_tokens: 2000 },
    };
  }
  return null;
}

// ── In-memory data stores ────────────────────
let recentCalls = [];

// ── Middleware ───────────────────────────────
app.use(express.json({ limit: '1mb' }));

// ── API routes: GET ──────────────────────────
app.get('/api/status', (_req, res) => {
  const p = pickProvider();
  res.json({ success: true, data: { ready: Boolean(p), provider: p?.name || null, model: p?.body.model || null } });
});

// ── API routes: POST ─────────────────────────
// 요청: { messages: [{ role: 'user' | 'assistant', content: '...' }, ...] }
// 응답: 한 줄에 하나씩 {"text":"..."} … {"done":true}  (중간에 실패하면 {"error":"..."})
app.post('/api/chat', async (req, res) => {
  const messages = req.body?.messages;
  const valid = Array.isArray(messages) && messages.length > 0
    && messages.every(m => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.trim())
    && messages.at(-1).role === 'user';
  if (!valid) return res.status(400).json({ success: false, message: '할매한테 할 말을 적어 주세요.' });
  if (messages.at(-1).content.length > MAX_CHARS) {
    return res.status(400).json({ success: false, message: `한 번에 ${MAX_CHARS}자까지만 보낼 수 있어요.` });
  }

  const provider = pickProvider();
  if (!provider) {
    return res.status(503).json({ success: false, message: '서버에 API 키가 없어요. .env 파일에 GEMINI_API_KEY를 넣어 주세요.' });
  }

  const now = Date.now();
  recentCalls = recentCalls.filter(t => now - t < RATE_LIMIT.windowMs);
  if (recentCalls.length >= RATE_LIMIT.max) {
    return res.status(429).json({ success: false, message: '할매가 숨이 차대요. 1분만 쉬었다가 물어봐 주세요.' });
  }
  recentCalls.push(now);

  // 지난 대화도 함께 보내야 AI가 앞의 말을 기억한다.
  const history = messages.slice(-MAX_HISTORY).map(m => ({ role: m.role, content: m.content.slice(0, 8000) }));
  while (history[0].role !== 'user') history.shift();
  const today = new Date().toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'full' });
  const system = { role: 'system', content: PERSONA.replace('{{TODAY}}', today) };

  // 사용자가 창을 닫거나 너무 오래 걸리면 AI 호출도 멈춘다.
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  res.on('close', () => ctrl.abort());
  const send = obj => res.write(JSON.stringify(obj) + '\n');

  try {
    const ai = await fetch(provider.url, {
      method: 'POST',
      headers: { Authorization: provider.auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...provider.body, messages: [system, ...history], stream: true }),
      signal: ctrl.signal,
    });
    if (!ai.ok) {
      console.error(`${provider.name} 오류 ${ai.status}: ${(await ai.text()).slice(0, 300)}`);
      const message = ai.status === 401 || ai.status === 403
        ? `${provider.name} API 키가 올바르지 않거나 권한이 없어요.`
        : ai.status === 429 || ai.status === 402
          ? `${provider.name} 사용 한도나 잔액이 부족해요.`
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
    send(gotText ? { done: true } : { error: '할매가 입을 꾹 다물었어요. 다시 물어봐 주세요.' });
    res.end();
  } catch (err) {
    if (res.destroyed) return; // 사용자가 먼저 나간 경우
    console.error('chat 오류:', err.message);
    const message = ctrl.signal.aborted ? '답이 너무 오래 걸려요. 다시 시도해 주세요.' : 'AI와 연결이 끊겼어요. 다시 시도해 주세요.';
    if (res.headersSent) { send({ error: message }); res.end(); }
    else res.status(502).json({ success: false, message });
  } finally {
    clearTimeout(timer);
  }
});

// ── 화면 (폴더 전체가 아니라 index.html 만 공개한다) ──
app.get('/', (_req, res) => res.sendFile(path.join(__dirname, 'index.html')));

// ── Error handler ────────────────────────────
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ success: false, message: status < 500 ? '요청 형식이 올바르지 않아요.' : '서버에 문제가 생겼어요.' });
});

// ── Startup & export ─────────────────────────
// 127.0.0.1: 내 컴퓨터에서만 접속된다 (남이 내 요금으로 쓰지 못하게)
if (require.main === module) {
  // 'localhost'가 IPv4(127.0.0.1)·IPv6(::1) 어느 쪽으로 풀려도 접속되게 둘 다 연다
  app.listen(PORT, '127.0.0.1', () => {
    const p = pickProvider();
    console.log(`옥분신당 문 열었다: http://localhost:${PORT}  (${p ? `${p.name} / ${p.body.model}` : 'API 키 없음'})`);
  });
  app.listen(PORT, '::1').on('error', () => { /* IPv6가 없는 컴퓨터면 넘어간다 */ });
}
module.exports = app;
