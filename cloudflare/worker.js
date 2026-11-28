/**
 * 여행책 도우미 (Cloudflare Worker)
 *
 *  GET /resolve?url=https://maps.app.goo.gl/xxxx
 *      → { url: "https://www.google.com/maps/place/...@26.51,127.86,..." }
 *      구글지도 짧은 링크가 넘어가는 긴 주소를 알려줌 (브라우저는 직접 못 읽음)
 *
 *  GET /translate?q=하얏트 리젠시 세라가키&area=오키나와
 *      → { en: "Hyatt Regency Seragaki", ja: "ハイアットリージェンシー瀬良垣" }
 *      한글 장소 이름을 지도 검색용 영어·일본어 이름으로 바꿈 (Workers AI, 무료 한도)
 *
 * 설정: Workers AI 바인딩 이름을 "AI"로 추가해야 /translate가 동작함.
 */

const ALLOWED_ORIGINS = [
  /^https:\/\/c0mesailaway1101-lab\.github\.io$/,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/,
  /^tauri:\/\/localhost$/,
  /^https?:\/\/tauri\.localhost$/,
];
const SHORT_HOSTS = ['maps.app.goo.gl', 'goo.gl', 'g.co', 'maps.google.com', 'www.google.com', 'google.com'];
// 앞에서부터 시도하고, 지원 종료 등으로 실패하면 다음 모델로 넘어감.
// (환경 변수 MODEL을 설정하면 그 모델을 가장 먼저 시도)
const AI_MODELS = [
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  '@cf/google/gemma-4-26b-a4b-it',
  '@cf/mistralai/mistral-small-3.1-24b-instruct',
  '@cf/meta/llama-3.1-8b-instruct-fp8',
];

function cors(origin) {
  const ok = ALLOWED_ORIGINS.some((re) => re.test(origin));
  return {
    'Access-Control-Allow-Origin': ok ? origin : 'null',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Vary': 'Origin',
  };
}
function json(data, origin, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin) },
  });
}

async function resolve(raw) {
  let url;
  try { url = new URL(raw); } catch { return { error: 'bad url' }; }
  if (url.protocol !== 'https:' || !SHORT_HOSTS.includes(url.hostname)) return { error: 'not a google maps link' };
  // 리다이렉트를 직접 따라가며 최종 주소를 찾음 (최대 6번)
  for (let i = 0; i < 6; i++) {
    const res = await fetch(url.toString(), { redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh) travelbook-helper' } });
    const loc = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && loc) {
      url = new URL(loc, url);
      if (/\/maps\//.test(url.pathname) && /@-?\d|!3d-?\d|[?&](q|query|ll)=-?\d/.test(url.href)) break;
      continue;
    }
    break;
  }
  return { url: url.toString() };
}

async function translate(env, q, area) {
  if (!env.AI) return { error: 'Workers AI binding "AI" is missing' };
  const prompt = `A Korean traveler typed this place name to search a map${area ? ` near ${area}` : ''}: "${q}"
It may be a hotel, shop, restaurant, sight, station or area, and may contain a small typo.
Give the name as it is officially written in English and in the local language (Japanese if in Japan).
Answer ONLY with JSON like {"en":"...","ja":"..."}.`;
  const input = {
    messages: [
      { role: 'system', content: 'You convert place names for map search. Reply with compact JSON only.' },
      { role: 'user', content: prompt },
    ],
    max_tokens: 160,
    temperature: 0.1,
  };
  const models = [env.MODEL, ...AI_MODELS].filter(Boolean);
  let out, lastErr;
  for (const model of models) {
    try { out = await env.AI.run(model, input); break; } catch (e) { lastErr = e; }
  }
  if (!out) return { error: String(lastErr?.message || lastErr || 'AI failed') };
  let text = out.response ?? out.choices?.[0]?.message?.content ?? out.result?.response ?? '';
  if (typeof text === 'object') text = JSON.stringify(text);
  text = String(text).replace(/<think>[\s\S]*?<\/think>/g, '');
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return { error: 'no answer' };
  try {
    const o = JSON.parse(m[0]);
    return { en: String(o.en || '').slice(0, 120), ja: String(o.ja || '').slice(0, 120) };
  } catch { return { error: 'bad answer' }; }
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    if (req.method !== 'GET') return json({ error: 'GET only' }, origin, 405);
    const u = new URL(req.url);
    try {
      if (u.pathname === '/resolve') {
        const r = await resolve(u.searchParams.get('url') || '');
        return json(r, origin, r.error ? 400 : 200);
      }
      if (u.pathname === '/translate') {
        if (!ALLOWED_ORIGINS.some((re) => re.test(origin))) return json({ error: 'forbidden' }, origin, 403);
        const q = (u.searchParams.get('q') || '').trim().slice(0, 80);
        const area = (u.searchParams.get('area') || '').trim().slice(0, 60);
        if (!q) return json({ error: 'empty' }, origin, 400);
        const r = await translate(env, q, area);
        return json(r, origin, r.error ? 500 : 200);
      }
      return json({ ok: true, service: 'travelbook-helper' }, origin);
    } catch (e) {
      return json({ error: String(e?.message || e) }, origin, 500);
    }
  },
};
