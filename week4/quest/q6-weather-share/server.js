// 우리 동네 날씨 서버: 날씨 API 키는 서버만 알고, 브라우저에는 결과만 보낸다.
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
app.disable('x-powered-by');
const PORT = process.env.PORT || 3009;
const OPENWEATHER = 'https://api.openweathermap.org/data/2.5';
const HOUR = 3600;

// 같은 지역은 10분 동안 다시 묻지 않는다 (무료 호출 한도 절약)
const CACHE_MS = 10 * 60 * 1000;
const CACHE_MAX = 500;
const cache = new Map();

// 키는 환경변수(Vercel) → 저장소 맨 위 .env(내 컴퓨터) 순서로 찾는다.
function readKey(name) {
  if (process.env[name]) return process.env[name].trim();
  try {
    const env = fs.readFileSync(path.join(__dirname, '..', '..', '..', '.env'), 'utf8');
    return (env.match(new RegExp(`^${name}=(.*)$`, 'm'))?.[1] ?? '').trim().replace(/^["']|["']$/g, '');
  } catch { return ''; }
}

// 실패해도 주소(키 포함)가 로그나 응답에 남지 않도록 이름과 상태 코드만 담는다.
async function getJson(label, url) {
  let r;
  try { r = await fetch(url, { signal: AbortSignal.timeout(8000) }); }
  catch { throw new Error(`${label} 연결 실패`); }
  if (!r.ok) throw new Error(`${label} ${r.status}`);
  return r.json();
}
const openWeather = (endpoint, lat, lon, key) =>
  getJson(`OpenWeather ${endpoint}`, `${OPENWEATHER}/${endpoint}?${new URLSearchParams({ lat, lon, units: 'metric', appid: key })}`);
// OpenWeather 무료판에는 오늘 하루 최고·최저가 없어서 키가 필요 없는 Open-Meteo에서 받는다.
const todayRange = (lat, lon) =>
  getJson('Open-Meteo', `https://api.open-meteo.com/v1/forecast?${new URLSearchParams({ latitude: lat, longitude: lon, daily: 'temperature_2m_max,temperature_2m_min', timezone: 'Asia/Seoul', forecast_days: 1 })}`);

// ── 내 옷장 ──────────────────────────────────
function parseCloset(md) {
  return [...md.matchAll(/^- *([^:\n]+): *(.+)$/gm)].map(([, name, rule]) => {
    const n = (rule.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    let range = null;
    if (/영하/.test(rule) && !n.length) range = [-Infinity, 0];
    else if (/~/.test(rule) && n.length === 2) range = n;
    else if (/이상/.test(rule) && n.length) range = [n[0], Infinity];
    else if (/이하|미만/.test(rule) && n.length) range = [-Infinity, n[0]];
    return range && { name: name.trim(), min: range[0], max: range[1] };
  }).filter(Boolean).sort((a, b) => a.min - b.min);
}

// 화면에 보이는 반올림한 기온으로 고른다. 옷 사이에 빈 기온이면 두 벌을 겹쳐 입으라고 한다.
function pickOutfit(closet, temp) {
  const t = Math.round(temp);
  const hit = closet.filter((c) => t >= c.min && t < c.max);
  if (hit.length) return { items: hit.map((c) => c.name), layered: false };
  const warmer = closet.filter((c) => c.max <= t).at(-1);
  const cooler = closet.find((c) => c.min > t);
  const items = [cooler, warmer].filter(Boolean).map((c) => c.name);
  return { items, layered: items.length === 2 };
}
const closet = parseCloset(fs.readFileSync(path.join(__dirname, '내옷장.md'), 'utf8'));

// ── 날씨 정리 ────────────────────────────────
const kst = (sec) => new Date((sec + 9 * HOUR) * 1000).toISOString(); // 앞부분만 잘라 한국 시간으로 쓴다

function describe(id) {
  if (id < 300) return { text: '천둥번개', scene: 'rain', icon: '⛈️' };
  if (id < 400) return { text: '이슬비', scene: 'rain', icon: '🌦️' };
  if (id < 600) return { text: '비', scene: 'rain', icon: '🌧️' };
  if (id >= 611 && id <= 616) return { text: '진눈깨비', scene: 'snow', icon: '🌨️' };
  if (id < 700) return { text: '눈', scene: 'snow', icon: '🌨️' };
  if (id < 800) return { text: '뿌연 하늘', scene: 'cloudy', icon: '🌫️' };
  if (id === 800) return { text: '맑음', scene: 'sunny', icon: '☀️' };
  if (id <= 802) return { text: '구름 조금', scene: 'sunny', icon: '🌤️' };
  return { text: '흐림', scene: 'cloudy', icon: '☁️' };
}

function airGrade({ pm10, pm2_5 }) { // 환경부 기준
  const a = pm10 <= 30 ? 0 : pm10 <= 80 ? 1 : pm10 <= 150 ? 2 : 3;
  const b = pm2_5 <= 15 ? 0 : pm2_5 <= 35 ? 1 : pm2_5 <= 75 ? 2 : 3;
  return ['좋음', '보통', '나쁨', '매우 나쁨'][Math.max(a, b)];
}

const slotView = (s) => ({
  day: kst(s.dt).slice(0, 10), hour: +kst(s.dt).slice(11, 13), temp: s.main.temp,
  pop: Math.round((s.pop ?? 0) * 100), ...describe(s.weather[0].id),
});
const isWet = (scene) => scene === 'rain' || scene === 'snow';

function toView(now, forecast, air, range, nowSec) {
  const current = describe(now.weather[0].id);
  const slots = forecast.list.filter((s) => s.dt > nowSec);
  const next = slots.slice(0, 8).map(slotView);

  // 우산: 지금 내리고 있거나, 앞으로 12시간 안에 비·눈 확률이 50% 이상일 때
  const wet = isWet(current.scene) ? { now: true, kind: current.scene }
    : next.slice(0, 4).filter((s) => isWet(s.scene) && s.pop >= 50).map((s) => ({ now: false, kind: s.scene, hour: s.hour, pop: s.pop }))[0];

  const tomorrow = kst(nowSec + 24 * HOUR).slice(0, 10);
  const commute = slots.map(slotView).find((s) => s.day === tomorrow && s.hour === 9);

  const temp = now.main.temp;
  const daily = range?.daily;
  const next24 = [temp, ...next.map((s) => s.temp)];
  const hasDaily = Number.isFinite(daily?.temperature_2m_max?.[0]) && Number.isFinite(daily?.temperature_2m_min?.[0]);
  return {
    time: kst(now.dt).slice(11, 16),
    temp, feels: now.main.feels_like, humidity: now.main.humidity, wind: now.wind.speed,
    ...current,
    night: now.dt < now.sys.sunrise || now.dt >= now.sys.sunset,
    rangeLabel: hasDaily ? '오늘' : '앞으로 24시간',
    max: Math.max(temp, ...(hasDaily ? [daily.temperature_2m_max[0]] : next24)),
    min: Math.min(temp, ...(hasDaily ? [daily.temperature_2m_min[0]] : next24)),
    outfit: pickOutfit(closet, temp),
    umbrella: wet ?? null,
    commute: commute ? { ...commute, outfit: pickOutfit(closet, commute.temp) } : null,
    next,
    air: air?.list?.[0] ? airGrade(air.list[0].components) : null,
  };
}

// ── API ──────────────────────────────────────
app.get('/api/weather', async (req, res) => {
  const lat = parseFloat(req.query.lat), lon = parseFloat(req.query.lon);
  // 우리나라 안만 받는다 (남이 아무 좌표나 보내 호출 한도를 쓰는 것 방지)
  if (!(lat >= 33 && lat <= 39 && lon >= 124 && lon <= 132)) {
    return res.status(400).json({ message: '우리나라 안의 동네만 볼 수 있어요.' });
  }
  const key = readKey('OPENWEATHER_API_KEY');
  if (!key) return res.status(503).json({ message: '서버에 날씨 키가 아직 없어요.' });

  const la = lat.toFixed(2), lo = lon.toFixed(2), id = `${la},${lo}`;
  try {
    let hit = cache.get(id);
    if (!hit || Date.now() - hit.at > CACHE_MS) {
      const [now, forecast, air, range] = await Promise.all([
        openWeather('weather', la, lo, key),
        openWeather('forecast', la, lo, key),
        openWeather('air_pollution', la, lo, key).catch(() => null), // 없어도 화면은 나온다
        todayRange(la, lo).catch(() => null),
      ]);
      hit = { at: Date.now(), data: toView(now, forecast, air, range, Math.floor(Date.now() / 1000)) };
      if (cache.size >= CACHE_MAX) cache.clear();
      cache.set(id, hit);
    }
    res.json(hit.data);
  } catch (err) {
    console.error('[weather]', err.message);
    res.status(502).json({ message: '날씨를 가져오지 못했어요.' });
  }
});
app.use('/api', (_req, res) => res.status(404).json({ message: '없는 주소예요.' }));

// ── 화면 ─────────────────────────────────────
// images 폴더와 index.html 만 공개한다 (server.js, .env 는 열리지 않는다)
app.use('/images', express.static(path.join(__dirname, 'images'), { maxAge: '1d', fallthrough: false }));
const page = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
app.get('/', (req, res) => {
  // 카톡 미리보기 그림은 전체 주소가 필요해서 지금 접속한 주소를 넣어 준다
  const host = String(req.headers['x-forwarded-host'] ?? req.headers.host ?? '');
  const origin = /^[\w.-]+(:\d+)?$/.test(host) ? `${/^localhost|^127\./.test(host) ? 'http' : 'https'}://${host}` : '';
  res.type('html').send(page.replaceAll('__ORIGIN__', origin));
});
app.use((_req, res) => res.redirect('/'));
app.use((err, _req, res, _next) => {
  console.error('[server]', err.message);
  res.status(err.status ?? 500).json({ message: '찾을 수 없거나 오류가 났어요.' });
});

if (require.main === module) app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
module.exports = app;
module.exports.parseCloset = parseCloset;
module.exports.pickOutfit = pickOutfit;
module.exports.toView = toView;
