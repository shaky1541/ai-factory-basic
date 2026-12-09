// ========================================
// 골드 시세 측정기 – 로컬 프록시 서버 (의존성 없음, Node 18+)
// ----------------------------------------
// - index.html 을 서빙하고, /api/* 요청을 gold-api.com 으로 중계한다.
// - API 키(GOLD_API_KEY)는 저장소 루트 .env 에서 읽어 서버에서만 붙인다.
//   (키를 브라우저 코드에 넣지 않기 위해 이 서버가 필요하다.)
// - gold-api 무료 한도: /price 6회/초, /history 10회/시간 → 서버에서 캐시한다.
// 실행: node week3/gold-price/server.mjs  →  http://localhost:8766
// ========================================
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(HERE, '../../.env');
const PORT = Number(process.env.PORT) || 8766;
const UPSTREAM = 'https://api.gold-api.com';

const PRICE_TTL = 30 * 1000;        // 실시간 시세는 30초마다 갱신됨
const HISTORY_TTL = 60 * 60 * 1000; // 히스토리는 시간당 10회 제한 → 1시간 캐시

async function loadApiKey() {
  if (process.env.GOLD_API_KEY) return process.env.GOLD_API_KEY.trim();
  try {
    const text = (await readFile(ENV_PATH, 'utf8')).replace(/﻿/g, '');
    let key = '';
    for (const line of text.split(/\r?\n/)) {   // 여러 줄이면 마지막 값을 사용
      const m = line.trim().match(/^GOLD_API_KEY\s*=\s*(.*)$/);
      if (m) key = m[1].trim().replace(/^["']|["']$/g, '');
    }
    return key;
  } catch { /* .env 없음 */ }
  return '';
}

const API_KEY = await loadApiKey();
const cache = new Map(); // key → { at, data }

const ERROR_TTL = 5 * 60 * 1000; // 실패도 5분간 기억 → 새로고침마다 한도를 소모하지 않게

async function cached(key, ttl, loader) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < (hit.error ? ERROR_TTL : ttl)) {
    if (hit.error) throw hit.error;
    return hit.data;
  }
  try {
    const data = await loader();
    cache.set(key, { at: Date.now(), data });
    return data;
  } catch (error) {
    cache.set(key, { at: Date.now(), error });
    throw error;
  }
}

async function upstream(pathAndQuery, needsKey = false) {
  const headers = { accept: 'application/json' };
  if (needsKey) {
    if (!API_KEY) throw Object.assign(new Error('GOLD_API_KEY 가 .env 에 없습니다'), { status: 500 });
    headers['x-api-key'] = API_KEY;
  }
  const res = await fetch(UPSTREAM + pathAndQuery, { headers });
  if (!res.ok) {
    const detail = (await res.text().catch(() => '')).slice(0, 200);
    throw Object.assign(new Error(`gold-api 응답 ${res.status}${detail ? `: ${detail}` : ''}`), { status: 502 });
  }
  return res.json();
}

// 현재가 (USD/oz → KRW/oz, 환율 포함)
const getPrice = () => cached('price', PRICE_TTL, () => upstream('/price/XAU/KRW'));

// 일별 평균가 히스토리 (USD/oz, 오래된 순)
function getHistory(days) {
  return cached(`history:${days}`, HISTORY_TTL, () => {
    const end = Math.floor(Date.now() / 1000);
    const start = end - days * 86400;
    const q = new URLSearchParams({
      symbol: 'XAU', startTimestamp: start, endTimestamp: end,
      groupBy: 'day', aggregation: 'avg', orderBy: 'asc',
    });
    return upstream(`/history?${q}`, true);
  });
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, hasKey: !!API_KEY });
    }
    if (url.pathname === '/api/price') {
      return sendJson(res, 200, await getPrice());
    }
    if (url.pathname === '/api/history') {
      const days = Math.min(365, Math.max(7, parseInt(url.searchParams.get('days'), 10) || 365));
      return sendJson(res, 200, await getHistory(days));
    }
    if (url.pathname === '/' || url.pathname === '/index.html') {
      const html = await readFile(path.join(HERE, 'index.html'));
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(html);
    }
    sendJson(res, 404, { error: 'not found' });
  } catch (err) {
    console.error('[gold-proxy]', err.message);
    sendJson(res, err.status || 500, { error: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`골드 시세 측정기: http://localhost:${PORT}  (API 키 ${API_KEY ? '로드됨' : '없음 → 데모 모드'})`);
});
