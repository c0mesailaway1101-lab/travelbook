'use strict';
/* ==========================================================
   여행책 · Travel Book
   - 데이터는 브라우저(localStorage)에 저장됩니다.
   - 기기 간 이동은 JSON 백업/가져오기로 합니다.
   ========================================================== */

const STORE_KEY = 'travelbook.v1';

const KINDS = {
  sight: { label: '관광지', icon: '📍', color: '#e07a5f' },
  stay:  { label: '숙소',   icon: '🏨', color: '#3d5a80' },
  food:  { label: '맛집',   icon: '🍜', color: '#d08c00' },
  note:  { label: '지도 메모', icon: '✏️', color: '#588157' },
};
const STATUS = {
  sight: ['가고싶음', '꼭 가기', '다녀옴'],
  stay:  ['후보', '예약완료', '보류'],
  food:  ['가고싶음', '꼭 가기', '다녀옴'],
  note:  [],
};
const COVER_COLORS = ['#3d5a80', '#c8553d', '#588157', '#8e6c8a', '#c99a2e', '#2a9d8f', '#6d4c41', '#264653'];
const MEMO_COLORS = ['#fff3b0', '#ffd6d6', '#d8f3dc', '#d6e8ff', '#eadcff', '#ffe5c2'];
const DEFAULT_MEMO_CATS = ['준비물', '할 일', '교통', '예산', '기타'];
const FLIGHT_TYPES = ['출국', '귀국', '경유', '국내선', '기타'];
// 체크리스트 / 짐 리스트 기본 항목 (여행마다 처음 한 번만 채워짐)
const DEFAULT_LISTS = {
  checklist: {
    '서류 · 예약': ['여권 유효기간 6개월 이상 남았는지 확인', '항공권 e-티켓 저장', '숙소 예약 확인', '여행자 보험 가입', 'Visit Japan Web 입국·세관 등록', '렌터카 예약 확인', '국제운전면허증 발급 (렌터카 이용 시)'],
    '돈 · 통신': ['엔화 환전', '해외 결제 카드 준비 (트래블 카드 등)', 'eSIM / 포켓와이파이 / 로밍 신청'],
    '출발 전날': ['현지 날씨 확인', '공항 가는 교통편 확인', '온라인 체크인', '집 전기·가스·창문 확인'],
  },
  packing: {
    '필수': ['여권', '지갑 · 카드', '엔화 현금', '휴대폰', '항공권 / 예약 확인서'],
    '전자기기': ['충전기 · 케이블', '보조배터리 (기내 반입)', '돼지코 어댑터 (일본 110V)', '이어폰'],
    '옷': ['속옷 · 양말', '잠옷', '겉옷', '편한 신발', '수영복', '모자 · 선글라스'],
    '세면 · 화장품': ['칫솔 · 치약', '스킨케어', '선크림', '렌즈 · 안경'],
    '상비약': ['소화제', '진통제 · 해열제', '멀미약', '밴드'],
    '기타': ['접이식 우산', '지퍼백 · 비닐봉투', '물티슈'],
  },
};
const LISTS = {
  checklist: { icon: '✅', title: '체크리스트', hint: '할 일 추가 (Enter)' },
  packing: { icon: '🧳', title: '짐 리스트', hint: '챙길 물건 추가 (Enter)' },
};

const F_NAME = ['name', '이름', 'text', { required: true }];
const PLACE_FIELDS = {
  sight: [
    F_NAME,
    ['status', '상태', 'select', { options: STATUS.sight }],
    ['hours', '운영시간 / 입장료', 'text', { placeholder: '09:00–17:00, ¥500' }],
    ['link', '링크', 'url', { placeholder: 'https://' }],
    ['memo', '메모', 'textarea', { wide: true }],
  ],
  stay: [
    F_NAME,
    ['status', '상태', 'select', { options: STATUS.stay }],
    ['area', '지역', 'text', { placeholder: '신주쿠' }],
    ['price', '가격 (1박)', 'text', { placeholder: '₩150,000' }],
    ['checkin', '체크인', 'date'],
    ['checkout', '체크아웃', 'date'],
    ['rating', '평점', 'rating'],
    ['link', '예약 / 정보 링크', 'url', { placeholder: 'https://' }],
    ['memo', '메모 (장단점, 조식 등)', 'textarea', { wide: true }],
  ],
  food: [
    F_NAME,
    ['status', '상태', 'select', { options: STATUS.food }],
    ['cuisine', '종류', 'text', { placeholder: '라멘, 카페, 이자카야…' }],
    ['area', '지역', 'text', { placeholder: '시부야' }],
    ['price', '가격대', 'text', { placeholder: '1인 ¥1,500' }],
    ['rating', '평점', 'rating'],
    ['link', '링크', 'url', { placeholder: 'https://' }],
    ['memo', '메모 (추천 메뉴, 웨이팅 등)', 'textarea', { wide: true }],
  ],
  note: [
    ['name', '제목', 'text', { required: true }],
    ['memo', '내용', 'textarea', { wide: true }],
  ],
};
const FLIGHT_FIELDS = [
  ['type', '구분', 'select', { options: FLIGHT_TYPES }],
  ['airline', '항공사', 'text', { placeholder: '대한항공' }],
  ['flightNo', '편명', 'text', { placeholder: 'KE703' }],
  ['bookingRef', '예약번호', 'text'],
  ['from', '출발 공항', 'text', { placeholder: 'ICN' }],
  ['to', '도착 공항', 'text', { placeholder: 'NRT' }],
  ['depart', '출발 일시 (현지)', 'datetime-local'],
  ['arrive', '도착 일시 (현지)', 'datetime-local'],
  ['seat', '좌석', 'text'],
  ['terminal', '터미널 / 게이트', 'text'],
  ['memo', '메모 (수하물 등)', 'textarea', { wide: true }],
];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const safeColor = (c, fb = COVER_COLORS[0]) => (/^#[0-9a-f]{3,8}$/i.test(c || '') ? c : fb);
const safeUrl = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
const hasLL = (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng);
const WD = ['일', '월', '화', '수', '목', '금', '토'];

function todayStr() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function addDays(s, n) { const d = new Date(s + 'T00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function daysBetween(a, b) { return Math.round((new Date(b + 'T00:00') - new Date(a + 'T00:00')) / 86400000); }
function fmtD(s, withYear = true) {
  if (!s) return '';
  const d = new Date(s + 'T00:00');
  if (isNaN(d)) return '';
  return `${withYear ? d.getFullYear() + '.' : ''}${d.getMonth() + 1}.${d.getDate()}(${WD[d.getDay()]})`;
}
function fmtRange(a, b) {
  if (!a) return '날짜 미정';
  if (!b) return fmtD(a);
  const n = daysBetween(a, b);
  const sameYear = a.slice(0, 4) === b.slice(0, 4);
  return `${fmtD(a)} – ${fmtD(b, !sameYear)}${n >= 0 ? ` · ${n}박 ${n + 1}일` : ''}`;
}
function fmtDT(s) {
  if (!s) return { date: '', time: '' };
  const d = new Date(s);
  if (isNaN(d)) return { date: '', time: '' };
  return { date: `${d.getMonth() + 1}/${d.getDate()}(${WD[d.getDay()]})`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}
function dday(s, e) {
  if (!s) return '';
  const t = todayStr();
  const n = daysBetween(t, s);
  if (n > 0) return `D-${n}`;
  if (n === 0) return 'D-DAY';
  if (e && daysBetween(t, e) >= 0) return `여행 중 · ${1 - n}일차`;
  return '';
}
function placeCounts(t) {
  const c = { sight: 0, stay: 0, food: 0, note: 0 };
  t.places.forEach((p) => { c[p.kind] = (c[p.kind] || 0) + 1; });
  return c;
}
function stars(n) { n = +n || 0; return n ? '★'.repeat(n) + '☆'.repeat(5 - n) : ''; }

/* ---------- storage ---------- */
function normalizeTrip(t) {
  t.flights ||= [];
  t.places ||= [];
  t.memos ||= [];
  // 메모장 여러 개: [{id, title, text}] (예전 한 개짜리 t.notepad는 첫 메모장으로 옮김)
  if (!Array.isArray(t.notepads) || !t.notepads.length) {
    t.notepads = [{ id: uid(), title: '메모장', text: typeof t.notepad === 'string' ? t.notepad : '' }];
  }
  delete t.notepad;
  t.itinerary ||= [];
  for (const kind of Object.keys(LISTS)) {
    if (!Array.isArray(t[kind])) {
      const d = DEFAULT_LISTS[kind];
      t[kind + 'Groups'] = Object.keys(d);
      t[kind] = Object.entries(d).flatMap(([group, items]) => items.map((text) => ({ id: uid(), group, text, done: false })));
    }
    if (!Array.isArray(t[kind + 'Groups'])) t[kind + 'Groups'] = [...new Set(t[kind].map((x) => x.group))];
  }
  t.memoCategories ||= [...DEFAULT_MEMO_CATS];
  t.color = safeColor(t.color);
  t.places.forEach((p) => {
    if (!KINDS[p.kind]) p.kind = 'sight';
    p.lat = p.lat == null || p.lat === '' ? null : +p.lat;
    p.lng = p.lng == null || p.lng === '' ? null : +p.lng;
  });
  return t;
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE_KEY));
    if (d && Array.isArray(d.trips)) { d.trips.forEach(normalizeTrip); return d; }
  } catch { /* ignore */ }
  return { version: 1, trips: [] };
}
let db = load();
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); }
  catch { toast('저장에 실패했어요. 저장 공간을 확인해 주세요.'); }
}
navigator.storage?.persist?.().catch(() => {});

/* ---------- ui state ---------- */
const ui = {
  view: 'shelf',
  tripId: null,
  tab: 'map',
  mapKinds: new Set(Object.keys(KINDS)),
  statusFilter: { stay: '전체', food: '전체' },
  memoCat: '전체',
  memoColor: MEMO_COLORS[0],
  mapDay: null,
  hideDone: { checklist: false, packing: false },
  focusAfter: null,
  pick: null,
  clickLL: null,
  geoResults: [],
  locResults: [],
};
let map = null, markerLayer = null, printMap = null;
const markers = new Map();
const app = $('#app');

const trip = () => db.trips.find((t) => t.id === ui.tripId);
const findPlace = (id) => trip()?.places.find((p) => p.id === id);

/* ---------- toast ---------- */
let toastTimer;
function toast(msg, undo) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button" id="toast-undo">되돌리기</button>' : ''}`;
  el.classList.add('show');
  if (undo) $('#toast-undo').onclick = () => { undo(); el.classList.remove('show'); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), undo ? 5000 : 2200);
}

/* ---------- modal ---------- */
function openModal({ title, body, submitLabel = '저장', onSubmit, footLeft = '', onOpen, wide }) {
  const dlg = $('#modal');
  const form = $('#modal-form');
  dlg.classList.toggle('wide', !!wide);
  form.innerHTML = `
    <header class="modal-head"><h3>${title}</h3><button type="button" class="icon-btn" data-close aria-label="닫기">✕</button></header>
    <div class="modal-body">${body}</div>
    <footer class="modal-foot">${footLeft}<span class="spacer"></span>
      <button type="button" class="btn ghost" data-close>취소</button>
      <button type="submit" class="btn primary">${submitLabel}</button>
    </footer>`;
  form.onsubmit = (e) => {
    e.preventDefault();
    if (onSubmit(new FormData(form), form) !== false) dlg.close();
  };
  form.onclick = (e) => { if (e.target.closest('[data-close]')) dlg.close(); };
  if (!dlg.open) dlg.showModal();
  onOpen?.(form);
  const first = form.querySelector('.modal-body input:not([type=hidden]):not([type=radio]), .modal-body textarea, .modal-body select');
  first?.focus();
}
const closeModal = () => $('#modal').open && $('#modal').close();

function fieldHTML([key, label, type, opt = {}], val) {
  const v = val ?? opt.default ?? '';
  let input;
  if (type === 'textarea') {
    input = `<textarea name="${key}" rows="4" placeholder="${esc(opt.placeholder || '')}">${esc(v)}</textarea>`;
  } else if (type === 'select') {
    input = `<select name="${key}">${opt.options.map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  } else if (type === 'rating') {
    input = `<select name="${key}">${[0, 1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${+v === n ? 'selected' : ''}>${n ? stars(n) : '— 없음'}</option>`).join('')}</select>`;
  } else {
    input = `<input type="${type}" name="${key}" value="${esc(v)}" ${opt.required ? 'required' : ''} placeholder="${esc(opt.placeholder || '')}" ${opt.maxlength ? `maxlength="${opt.maxlength}"` : ''}>`;
  }
  return `<label class="field ${opt.wide || type === 'textarea' ? 'wide' : ''}"><span>${label}</span>${input}</label>`;
}
function formToObj(fd) { const o = {}; for (const [k, v] of fd.entries()) o[k] = typeof v === 'string' ? v.trim() : v; return o; }

/* ---------- geocoding (OpenStreetMap Nominatim) ---------- */
async function geocode(q, viewbox) {
  const params = new URLSearchParams({ format: 'jsonv2', limit: '6', 'accept-language': 'ko', q });
  if (viewbox) params.set('viewbox', viewbox);
  const r = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
  if (!r.ok) throw new Error('geocode failed');
  return (await r.json()).map((x) => ({
    name: x.name || x.display_name.split(',')[0],
    address: x.display_name,
    lat: +(+x.lat).toFixed(6),
    lng: +(+x.lon).toFixed(6),
  }));
}
/* ---------- 장소 검색: 구글지도 링크 · 좌표 · 일본 주소 · 여행지 우선 ---------- */
const HAS_JA = /[\u3040-\u30ff\u3400-\u9fff]/;
const HAS_KO = /[\uac00-\ud7a3]/;
/** 구글지도 링크나 "26.69, 127.87" 같은 좌표에서 위치 꺼내기 */
function parseLocationText(q) {
  let s = q.trim();
  try { s = decodeURIComponent(s); } catch { /* keep */ }
  const num = '(-?\\d{1,3}\\.\\d+)';
  const isUrl = /^https?:\/\//.test(s);
  const pats = isUrl
    ? [new RegExp(`!3d${num}!4d${num}`), new RegExp(`@${num},${num}`), new RegExp(`[?&](?:q|query|ll|center|destination)=(?:loc:)?${num},\\s*${num}`)]
    : [new RegExp(`^${num}\\s*,\\s*${num}$`)];
  for (const re of pats) {
    const m = s.match(re);
    if (m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180) {
      const name = isUrl ? (s.match(/\/place\/([^/@?]+)/)?.[1] || '').replace(/\+/g, ' ') : '';
      return { lat: +(+m[1]).toFixed(6), lng: +(+m[2]).toFixed(6), name: name || '선택한 위치', address: isUrl ? '구글지도 링크에서 가져온 위치' : '' };
    }
  }
  return null;
}
/** 일본 국토지리원 주소 검색 (무료 · 일본어 주소/지명) */
async function gsiSearch(q) {
  const r = await fetch(`https://msearch.gsi.go.jp/address-search/AddressSearch?q=${encodeURIComponent(q)}`);
  if (!r.ok) return [];
  return (await r.json()).slice(0, 6).map((f) => ({
    name: f.properties.title,
    address: `${f.properties.title} (일본 주소 검색)`,
    lat: +f.geometry.coordinates[1].toFixed(6),
    lng: +f.geometry.coordinates[0].toFixed(6),
  }));
}
/** 여행지 주변을 우선으로 찾는 영역: 지금 지도 화면 → 저장된 화면 → 장소들, 최소 ±0.6° */
function searchArea() {
  const t = trip();
  let c, span = 0.6;
  if (map) {
    const b = map.getBounds();
    c = b.getCenter();
    span = Math.max(span, (b.getNorth() - b.getSouth()) / 2, (b.getEast() - b.getWest()) / 2);
  } else if (t?.mapView) c = { lat: t.mapView.lat, lng: t.mapView.lng };
  else {
    const pts = t?.places.filter(hasLL) || [];
    if (pts.length) c = { lat: pts.reduce((a, p) => a + p.lat, 0) / pts.length, lng: pts.reduce((a, p) => a + p.lng, 0) / pts.length };
  }
  if (!c || span > 20) return null;
  return [c.lng - span, c.lat + span, c.lng + span, c.lat - span].map((n) => n.toFixed(4)).join(',');
}
async function nominatim(q, viewbox, bounded) {
  const params = new URLSearchParams({ format: 'jsonv2', limit: '6', 'accept-language': 'ko', q });
  if (viewbox) { params.set('viewbox', viewbox); if (bounded) params.set('bounded', '1'); }
  const r = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
  if (!r.ok) throw new Error('geocode failed');
  return (await r.json()).map((x) => ({
    name: x.name || x.display_name.split(',')[0],
    address: x.display_name,
    lat: +(+x.lat).toFixed(6),
    lng: +(+x.lon).toFixed(6),
  }));
}
/* 여행책 도우미 서버 (Cloudflare Worker, cloudflare/worker.js): 구글지도 짧은 링크 풀기 · 한글 이름 번역 */
const HELPER_URL = 'https://travelbook-helper.c0me-sail-away1101-ab1.workers.dev';
async function helper(path, params) {
  if (!HELPER_URL) return null;
  try {
    const r = await fetch(`${HELPER_URL}${path}?${new URLSearchParams(params)}`);
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
/** 검색 영역(viewbox 문자열) 안의 결과만 남김 */
function inArea(list, area) {
  if (!area) return list;
  const [w, n, e, so] = area.split(',').map(Number);
  return list.filter((r) => r.lng >= w && r.lng <= e && r.lat >= so && r.lat <= n);
}
/** 한글 이름을 영어·일본어로 바꿔서 다시 검색 */
async function translatedSearch(q, area) {
  const t = trip();
  const tr = await helper('/translate', { q, area: t?.destination || '' });
  if (!tr) return [];
  for (const term of [tr.en, tr.ja].filter(Boolean)) {
    let res = area ? await nominatim(term, area, true) : [];
    if (!res.length && HAS_JA.test(term)) res = inArea(await gsiSearch(term).catch(() => []), area);
    if (!res.length && !area) res = await nominatim(term, null, false);
    if (res.length) {
      res.forEach((r) => { r.address = `🔤 "${term}"(으)로 찾음 · ${r.address}`; });
      return res;
    }
  }
  return [];
}
async function searchPlaces(q) {
  let loc = parseLocationText(q);
  if (loc) return [loc];
  if (/^https?:\/\//.test(q.trim())) {
    // 짧은 링크(maps.app.goo.gl 등)는 도우미 서버로 긴 주소를 알아낸 뒤 다시 해석
    const r = await helper('/resolve', { url: q.trim() });
    loc = r?.url && parseLocationText(r.url);
    if (loc) return [loc];
    const e = new Error('link'); e.code = HELPER_URL ? 'link' : 'shortlink'; throw e;
  }
  const area = searchArea();
  const looksAddr = HAS_JA.test(q) && /[0-9０-９]|[都道府県市区町村]|丁目|番地/.test(q);
  const gsi = HAS_JA.test(q) ? gsiSearch(q).catch(() => []) : Promise.resolve([]);
  let res = [];
  if (area) res = await nominatim(q, area, true);
  if (!res.length && area && HAS_KO.test(q) && /\s/.test(q)) res = await nominatim(q.replace(/\s+/g, ''), area, true);
  const g = await gsi;
  if (looksAddr) res = [...g, ...res]; else if (!res.length) res = inArea(g, area);
  if (!res.length && HAS_KO.test(q)) res = await translatedSearch(q, area);
  if (!res.length) {
    res = await nominatim(q, area, false);
    if (!res.length && HAS_KO.test(q) && /\s/.test(q)) res = await nominatim(q.replace(/\s+/g, ''), area, false);
    if (area) res.forEach((r) => { r.address = `⚠️ 여행 지역 밖 · ${r.address}`; });
  }
  const seen = new Set();
  return res.filter((r) => { const k = `${r.lat.toFixed(4)},${r.lng.toFixed(4)}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
}
function searchErrorHTML(e) {
  if (e?.code === 'shortlink') return '<p class="muted small">짧은 링크는 아직 읽을 수 없어요. 링크를 브라우저에서 열고 주소창의 긴 링크를 복사해 붙여넣어 주세요.</p>';
  if (e?.code === 'link') return '<p class="muted small">이 링크에서 위치를 찾지 못했어요. 구글지도에서 장소를 연 뒤 공유 링크를 다시 복사해 보세요.</p>';
  return '<p class="muted small">검색에 실패했어요 (인터넷 연결 확인)</p>';
}
const NO_RESULT = '<p class="muted small">결과가 없어요. 일본어 이름·주소나 영어로 찾아보거나, 구글지도 링크를 붙여넣어 보세요.</p>';

async function reverseGeocode(lat, lng) {
  const params = new URLSearchParams({ format: 'jsonv2', lat, lon: lng, zoom: '18', 'accept-language': 'ko' });
  const r = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`);
  if (!r.ok) throw new Error('reverse failed');
  const x = await r.json();
  return { name: x.name || '', address: x.display_name || '' };
}

/* ==========================================================
   책장 (Shelf)
   ========================================================== */
function showShelf() {
  flushNotepad();
  destroyMap();
  ui.view = 'shelf';
  ui.tripId = null;
  const planning = db.trips.filter((t) => t.status !== 'done').sort((a, b) => (a.startDate || '9999').localeCompare(b.startDate || '9999'));
  const done = db.trips.filter((t) => t.status === 'done').sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
  app.innerHTML = `
    <header class="shelf-head">
      <div class="brand">
        <img src="icons/icon.svg" alt="" class="logo">
        <div><h1>여행책</h1><p>나의 여행 아카이브</p></div>
      </div>
      <div class="head-actions">
        <button class="btn ghost" data-action="export-json" title="모든 여행을 JSON 파일로 저장">⬇︎ 백업</button>
        <button class="btn ghost" data-action="import-json" title="백업 파일 불러오기">⬆︎ 가져오기</button>
        <button class="btn primary" data-action="new-trip">＋ 새 여행</button>
      </div>
    </header>
    <main class="shelf">
      ${db.trips.length ? '' : `
        <div class="welcome">
          <h2>첫 번째 여행책을 만들어 보세요</h2>
          <p>여행마다 한 권씩, 지도·숙소·맛집·항공편·메모를 모아둘 수 있어요.</p>
          <div class="row"><button class="btn primary" data-action="new-trip">＋ 새 여행 만들기</button>
          <button class="btn ghost" data-action="sample-trip">샘플 여행 둘러보기</button></div>
        </div>`}
      ${shelfSection('계획 중인 여행', planning, true)}
      ${done.length ? shelfSection('다녀온 여행', done, false) : ''}
    </main>`;
}
function shelfSection(title, list, withNew) {
  return `
    <section class="shelf-section">
      <h2>${title} <span class="count">${list.length}</span></h2>
      <div class="books">
        ${list.map(bookHTML).join('')}
        ${withNew ? `<button class="book book-new" data-action="new-trip"><span class="plus">＋</span><em>새 여행 책</em></button>` : ''}
      </div>
      <div class="plank"></div>
    </section>`;
}
function bookHTML(t) {
  const dd = t.status === 'done' ? '' : dday(t.startDate, t.endDate);
  const c = placeCounts(t);
  return `
    <a class="book" href="#/trip/${t.id}" style="--c:${safeColor(t.color)}">
      <div class="cover">
        ${dd ? `<span class="badge">${dd}</span>` : ''}
        <div class="emoji">${esc(t.emoji || '✈️')}</div>
        <h3>${esc(t.title)}</h3>
        <p class="dest">${esc(t.destination || '')}</p>
        <p class="dates">${fmtRange(t.startDate, t.endDate)}</p>
        <p class="stats"><span>📍${c.sight}</span><span>🏨${c.stay}</span><span>🍜${c.food}</span><span>📝${t.memos.length}</span></p>
      </div>
    </a>`;
}

function tripForm(t) {
  const v = t || { color: COVER_COLORS[db.trips.length % COVER_COLORS.length], emoji: '✈️', status: 'planning' };
  openModal({
    title: t ? '여행 정보 수정' : '새 여행 책 만들기',
    submitLabel: t ? '저장' : '만들기',
    body: `
      <div class="grid">
        ${fieldHTML(['title', '여행 이름', 'text', { required: true, placeholder: '도쿄 겨울 여행', wide: true }], v.title)}
        ${fieldHTML(['destination', '여행지', 'text', { placeholder: '일본 도쿄' }], v.destination)}
        ${fieldHTML(['emoji', '표지 이모지', 'text', { maxlength: 4 }], v.emoji)}
        ${fieldHTML(['startDate', '출발일', 'date'], v.startDate)}
        ${fieldHTML(['endDate', '돌아오는 날', 'date'], v.endDate)}
        <div class="field wide"><span>표지 색</span><div class="swatches">
          ${COVER_COLORS.map((c) => `<label class="swatch" style="--s:${c}"><input type="radio" name="color" value="${c}" ${c === v.color ? 'checked' : ''}><i></i></label>`).join('')}
        </div></div>
        <label class="field"><span>상태</span><select name="status">
          <option value="planning" ${v.status !== 'done' ? 'selected' : ''}>계획 중</option>
          <option value="done" ${v.status === 'done' ? 'selected' : ''}>다녀옴 (아카이브)</option>
        </select></label>
      </div>`,
    footLeft: t ? '<button type="button" class="btn danger ghost" id="del-trip">여행 삭제</button>' : '',
    onOpen: (form) => {
      $('#del-trip', form)?.addEventListener('click', () => {
        if (!confirm(`'${t.title}' 여행을 삭제할까요?\n안의 모든 장소·메모·항공편이 함께 지워지며 되돌릴 수 없어요.`)) return;
        db.trips = db.trips.filter((x) => x.id !== t.id);
        save();
        closeModal();
        location.hash = '#/';
        toast('여행을 삭제했어요');
      });
    },
    onSubmit: (fd) => {
      const o = formToObj(fd);
      if (!o.title) return false;
      o.color = safeColor(o.color);
      if (t) {
        Object.assign(t, o);
        changed();
        $('.trip')?.style.setProperty('--c', t.color);
        toast('저장했어요');
      } else {
        const nt = normalizeTrip({ id: uid(), createdAt: Date.now(), updatedAt: Date.now(), ...o });
        db.trips.push(nt);
        save();
        location.hash = `#/trip/${nt.id}`;
      }
    },
  });
}

/* ==========================================================
   여행 상세 (Trip)
   ========================================================== */
function openTrip(id) {
  if (ui.view === 'trip' && ui.tripId === id) return;
  flushNotepad();
  destroyMap();
  const t = db.trips.find((x) => x.id === id);
  ui.view = 'trip';
  ui.tripId = id;
  ui.memoCat = '전체';
  ui.mapDay = null;
  ui.pick = null;
  app.innerHTML = `
    <div class="trip" style="--c:${t.color}">
      <header class="trip-head" id="trip-head"></header>
      <section class="flights" id="flights" aria-label="항공편"></section>
      <nav class="tabs" id="tabs"></nav>
      <nav class="subtabs" id="subtabs"></nav>
      <div class="trip-main">
      <div class="panels">
        <section class="panel" data-panel="map">
          <aside class="map-side">
            <div class="search">
              <input id="geo-q" type="search" placeholder="장소·주소 검색, 구글지도 링크" autocomplete="off">
              <button class="btn primary small" data-action="geo-search">검색</button>
            </div>
            <div id="geo-results"></div>
            <div id="day-filter"></div>
            <div class="kind-filter" id="kind-filter"></div>
            <div class="pin-list" id="pin-list"></div>
          </aside>
          <div class="map-wrap">
            <div id="map"></div>
            <button class="map-fit btn small" data-action="fit-all" title="모든 핀 보기">⤢ 전체 보기</button>
            <div class="map-hint" id="map-hint"></div>
          </div>
        </section>
        <section class="panel" data-panel="plan"><div id="plan-board"></div></section>
        <section class="panel" data-panel="checklist"><div id="checklist-board"></div></section>
        <section class="panel" data-panel="packing"><div id="packing-board"></div></section>
        <section class="panel" data-panel="stay"><div id="stay-list"></div></section>
        <section class="panel" data-panel="food"><div id="food-list"></div></section>
        <section class="panel" data-panel="memo"><div id="memo-board"></div></section>
      </div>
      <aside class="notepad ${notepadOpen() ? 'open' : ''}" id="notepad" aria-label="빠른 메모장">
        <button class="np-tab" data-action="notepad-toggle" title="메모장 열기 (⌘/Ctrl + .)"><span>📓</span><b>메모장</b></button>
        <div class="np-body">
          <div class="np-head">
            <h2>📓 메모장</h2>
            <span class="np-status" id="np-status"></span>
            <button class="icon-btn" data-action="notepad-toggle" title="메모장 접기 (⌘/Ctrl + .)" aria-label="메모장 접기">⇥</button>
          </div>
          <nav class="np-pages" id="np-pages"></nav>
          <textarea id="np-text" spellcheck="false" placeholder="생각나는 걸 바로 적어 두세요.&#10;자동으로 저장돼요.&#10;&#10;예) 렌터카 예약 확인, 환전 3만엔, 츄라우미 오전 입장…"></textarea>
        </div>
      </aside>
      </div>
    </div>`;
  setupNotepad();
  $('#geo-q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); mapSearch(); } });
  renderTripHead();
  renderFlights();
  refreshAll();
  showTab(ui.tab);
}

/* ---------- 메모장 (오른쪽 접이식) ---------- */
const NP_KEY = 'travelbook.notepadOpen';
function notepadOpen() {
  const wide = !matchMedia('(max-width: 760px)').matches;
  try { const v = localStorage.getItem(NP_KEY); return v == null ? wide : v === '1'; } catch { return wide; }
}
let npTimer;
// 지금 보고 있는 메모장 (창마다 따로 기억)
const NP_CUR_KEY = (id) => 'travelbook.np.' + id;
function curPad(t = trip()) {
  if (!t) return null;
  let id = ui.npCur?.[t.id];
  if (id == null) { try { id = localStorage.getItem(NP_CUR_KEY(t.id)); } catch { /* ignore */ } }
  return t.notepads.find((p) => p.id === id) || t.notepads[0];
}
function setCurPad(id) {
  const t = trip();
  (ui.npCur ||= {})[t.id] = id;
  try { localStorage.setItem(NP_CUR_KEY(t.id), id); } catch { /* ignore */ }
}
function renderNpPages() {
  const t = trip(), cur = curPad(t), el = $('#np-pages');
  if (!el || !t) return;
  el.innerHTML = t.notepads.map((p) => {
    const on = p.id === cur.id;
    return `<button class="np-page ${on ? 'on' : ''}" data-action="${on ? 'np-edit' : 'np-switch'}" data-id="${p.id}"
      title="${on ? '이름 바꾸기 · 삭제' : '이 메모장 열기'}">${esc(p.title || '메모장')}${on ? ' <i>✎</i>' : ''}</button>`;
  }).join('') + `<button class="np-page np-new" data-action="np-add" title="새 메모장" aria-label="새 메모장">＋</button>`;
  el.querySelector('.np-page.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function switchPad(id, focus = true, flush = true) {
  if (flush) flushNotepad();
  setCurPad(id);
  const ta = $('#np-text');
  ta.value = curPad().text || '';
  ta.scrollTop = 0;
  $('#np-status').textContent = '';
  renderNpPages();
  if (focus) ta.focus();
}
function addPad() {
  flushNotepad();
  const t = trip();
  openModal({
    title: '새 메모장',
    body: `<div class="grid">${fieldHTML(['title', '메모장 이름', 'text', { required: true, wide: true, placeholder: '예: 쇼핑 목록, 1일차 메모' }], `메모장 ${t.notepads.length + 1}`)}</div>`,
    submitLabel: '만들기',
    onSubmit: (fd) => {
      const title = formToObj(fd).title;
      if (!title) return false;
      const p = { id: uid(), title, text: '' };
      t.notepads.push(p);
      t.updatedAt = Date.now();
      save();
      setTimeout(() => switchPad(p.id), 0);
    },
  });
}
function padForm(id) {
  flushNotepad();
  const t = trip();
  const p = t.notepads.find((x) => x.id === id);
  if (!p) return;
  openModal({
    title: '메모장 이름 바꾸기',
    body: `<div class="grid">${fieldHTML(['title', '메모장 이름', 'text', { required: true, wide: true }], p.title)}</div>`,
    footLeft: t.notepads.length > 1 ? `<button type="button" class="btn ghost danger" id="pad-del">메모장 삭제</button>` : '',
    onOpen: (form) => {
      $('#pad-del', form)?.addEventListener('click', () => {
        if (p.text.trim() && !confirm(`'${p.title}' 메모장을 삭제할까요?\n적어 둔 내용도 함께 지워져요.`)) return;
        const i = t.notepads.indexOf(p);
        t.notepads.splice(i, 1);
        t.updatedAt = Date.now();
        save();
        closeModal();
        switchPad(t.notepads[Math.max(0, i - 1)].id, false, false); // 지운 메모장 글을 다른 메모장에 저장하지 않도록
        toast(`'${p.title}' 메모장을 삭제했어요`, () => {
          t.notepads.splice(i, 0, p);
          save();
          switchPad(p.id, false);
        });
      });
    },
    onSubmit: (fd) => {
      const title = formToObj(fd).title;
      if (!title) return false;
      p.title = title;
      t.updatedAt = Date.now();
      save();
      renderNpPages();
    },
  });
}
function setupNotepad() {
  const ta = $('#np-text');
  ta.value = curPad().text || '';
  renderNpPages();
  ta.addEventListener('input', () => {
    $('#np-status').textContent = '입력 중…';
    clearTimeout(npTimer);
    npTimer = setTimeout(flushNotepad, 400);
  });
  ta.addEventListener('blur', flushNotepad);
}
function flushNotepad() {
  clearTimeout(npTimer);
  const ta = $('#np-text'), t = trip(), p = curPad(t);
  if (!ta || !p || p.text === ta.value) return;
  p.text = ta.value;
  t.updatedAt = Date.now();
  save();
  const st = $('#np-status');
  if (st) st.textContent = '저장됨 ✓';
}
function toggleNotepad(force) {
  const el = $('#notepad');
  if (!el) return;
  const open = force ?? !el.classList.contains('open');
  el.classList.toggle('open', open);
  try { localStorage.setItem(NP_KEY, open ? '1' : '0'); } catch { /* ignore */ }
  if (open) $('#np-text').focus(); else flushNotepad();
  setTimeout(() => map?.invalidateSize(), 260);
}

function changed() {
  const t = trip();
  if (!t) return;
  t.updatedAt = Date.now();
  save();
  renderTripHead();
  renderFlights();
  refreshAll();
}
function refreshAll() {
  renderTabs();
  renderKindFilter();
  renderPinList();
  refreshMarkers();
  renderPlaceCards('stay');
  renderPlaceCards('food');
  renderMemos();
  renderItinerary();
  renderList('checklist');
  renderList('packing');
  renderDayFilter();
  updateHint();
  if (ui.focusAfter) { $(ui.focusAfter)?.focus(); ui.focusAfter = null; }
}

function renderTripHead() {
  const t = trip();
  const dd = t.status === 'done' ? '다녀온 여행' : dday(t.startDate, t.endDate);
  $('#trip-head').innerHTML = `
    <a class="back" href="#/" title="책장으로">← 책장</a>
    <div class="title">
      <span class="emoji">${esc(t.emoji || '✈️')}</span>
      <div>
        <h1>${esc(t.title)} ${dd ? `<span class="badge">${dd}</span>` : ''}</h1>
        <p>${esc(t.destination || '')}${t.destination ? ' · ' : ''}${fmtRange(t.startDate, t.endDate)}</p>
      </div>
    </div>
    <div class="head-actions">
      <button class="btn ghost" data-action="edit-trip">✎ 여행 정보</button>
      <button class="btn primary" data-action="export-pdf">⎙ PDF로 저장</button>
    </div>`;
}

function sortedFlights(t) { return [...t.flights].sort((a, b) => (a.depart || '9').localeCompare(b.depart || '9')); }
function renderFlights() {
  const t = trip();
  const fl = sortedFlights(t);
  $('#flights').innerHTML = `
    <div class="flight-strip">
      ${fl.map(flightCard).join('')}
      <button class="flight-add" data-action="add-flight">＋ 항공편${fl.length ? '' : ' 추가'}</button>
    </div>`;
}
function flightCard(f) {
  const d = fmtDT(f.depart), a = fmtDT(f.arrive);
  const sub = [d.date, f.bookingRef && `예약 ${esc(f.bookingRef)}`, f.seat && `좌석 ${esc(f.seat)}`].filter(Boolean).join(' · ');
  return `
    <button class="ticket" data-action="edit-flight" data-id="${f.id}" title="클릭해서 수정">
      <span class="t-type">${esc(f.type || '항공편')}${f.airline || f.flightNo ? ` · ${esc([f.airline, f.flightNo].filter(Boolean).join(' '))}` : ''}</span>
      <span class="t-route">
        <b>${esc(f.from || '—')}</b><small>${d.time}</small>
        <i class="plane">✈</i>
        <b>${esc(f.to || '—')}</b><small>${a.time}${a.date && a.date !== d.date ? ` <em>${a.date}</em>` : ''}</small>
      </span>
      ${sub ? `<span class="t-sub">${sub}</span>` : ''}
    </button>`;
}
function flightForm(f) {
  const t = trip();
  openModal({
    title: f ? '항공편 수정' : '항공편 추가',
    body: `<div class="grid">${FLIGHT_FIELDS.map((x) => fieldHTML(x, f?.[x[0]] ?? (x[0] === 'type' ? (t.flights.length ? '귀국' : '출국') : ''))).join('')}</div>`,
    footLeft: f ? '<button type="button" class="btn danger ghost" id="del-flight">삭제</button>' : '',
    onOpen: (form) => {
      $('#del-flight', form)?.addEventListener('click', () => {
        const idx = t.flights.indexOf(f);
        t.flights.splice(idx, 1);
        closeModal();
        changed();
        toast('항공편을 삭제했어요', () => { t.flights.splice(idx, 0, f); changed(); });
      });
    },
    onSubmit: (fd) => {
      const o = formToObj(fd);
      if (f) Object.assign(f, o); else t.flights.push({ id: uid(), ...o });
      changed();
    },
  });
}

// 지도 탭 아래 하위 탭: 지도·관광지 / 숙소 / 맛집 / 메모
const MAP_SUBS = ['map', 'stay', 'food', 'memo'];
const tabGroup = (tab) => (MAP_SUBS.includes(tab) ? 'map' : tab);
function renderTabs() {
  const t = trip();
  const c = placeCounts(t);
  const done = (k) => `${t[k].filter((x) => x.done).length}/${t[k].length}`;
  const tabs = [
    ['map', '🗺', '지도', t.places.length],
    ['plan', '🗓', '일정', t.itinerary.length],
    ['checklist', '✅', '체크리스트', done('checklist')],
    ['packing', '🧳', '짐', done('packing')],
  ];
  const subs = [
    ['map', '📍', '지도 · 관광지', c.sight + c.note],
    ['stay', '🏨', '숙소', c.stay],
    ['food', '🍜', '맛집', c.food],
    ['memo', '📝', '메모', t.memos.length],
  ];
  $('#tabs').innerHTML = tabs.map(([k, ic, label, n]) =>
    `<button class="tab" data-action="tab" data-tab="${k}" data-top="1"><span>${ic}</span> ${label} <i>${n}</i></button>`).join('');
  $('#subtabs').innerHTML = subs.map(([k, ic, label, n]) =>
    `<button class="subtab" data-action="tab" data-tab="${k}"><span>${ic}</span> ${label} <i>${n}</i></button>`).join('');
  markTabs();
}
function markTabs() {
  const g = tabGroup(ui.tab);
  $$('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === g));
  $$('.subtab').forEach((b) => b.classList.toggle('on', b.dataset.tab === ui.tab));
  $('#subtabs')?.classList.toggle('show', g === 'map');
}
function showTab(tab, fromTop) {
  // 위쪽 '지도' 탭을 누르면 마지막에 보던 하위 탭(숙소·맛집·메모 등)으로
  if (fromTop && tab === 'map' && MAP_SUBS.includes(ui.mapSub)) tab = ui.mapSub;
  ui.tab = tab;
  if (MAP_SUBS.includes(tab)) ui.mapSub = tab;
  $$('.panel').forEach((p) => p.classList.toggle('active', p.dataset.panel === tab));
  markTabs();
  if (tab === 'map') {
    ensureMap();
    setTimeout(() => map?.invalidateSize(), 0);
  }
}

/* ---------- 지도 ---------- */
function pinIcon(kind) {
  const k = KINDS[kind] || KINDS.sight;
  return L.divIcon({
    className: 'pin-wrap',
    html: `<div class="pin" style="--pc:${k.color}"><span>${k.icon}</span></div>`,
    iconSize: [34, 42], iconAnchor: [17, 40], popupAnchor: [0, -36],
  });
}
/* 지도 바탕: OpenFreeMap 벡터 지도 (글자를 한글 + 영어로 표시). WebGL이 안 되면 OSM 이미지 지도로 대체 */
const VECTOR_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const VECTOR_ATTR = '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>';
// 한글 이름이 있으면 "한글 + (작게) 영어", 없으면 영어, 둘 다 없으면 현지어
const LABEL_KO_EN = ['case',
  ['has', 'name:ko'], ['format',
    ['get', 'name:ko'], {},
    ['case', ['all', ['has', 'name:en'], ['!=', ['get', 'name:en'], ['get', 'name:ko']]], ['concat', '\n', ['get', 'name:en']], ''], { 'font-scale': 0.78 }],
  ['has', 'name:en'], ['get', 'name:en'],
  ['get', 'name']];
let glOK;
function canUseGL() {
  if (glOK !== undefined) return glOK;
  try {
    const c = document.createElement('canvas');
    glOK = !!(window.maplibregl && L.maplibreGL && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { glOK = false; }
  return glOK;
}
function localizeLabels(gm) {
  const apply = () => {
    for (const l of gm.getStyle()?.layers || []) {
      const tf = l.type === 'symbol' && l.layout?.['text-field'];
      if (tf && JSON.stringify(tf).includes('name')) gm.setLayoutProperty(l.id, 'text-field', LABEL_KO_EN);
    }
  };
  if (gm.isStyleLoaded()) apply();
  gm.on('style.load', apply);
}
/** 바탕 지도를 leaflet 지도에 붙이고, 다 그려지면 끝나는 Promise와 함께 돌려줌 */
function addBaseLayer(lmap, glOpts = {}) {
  if (canUseGL()) {
    try {
      const gl = L.maplibreGL({ style: VECTOR_STYLE, attribution: VECTOR_ATTR, ...glOpts }).addTo(lmap);
      // 지도 위치가 정해진 뒤에야 벡터 지도가 만들어지므로 whenReady에서 설정
      const ready = new Promise((res) => {
        setTimeout(res, 8000);
        lmap.whenReady(() => {
          const gm = gl.getMaplibreMap();
          if (!gm) { res(); return; }
          localizeLabels(gm);
          gm.once('idle', res);
        });
      });
      return { layer: gl, get gm() { return gl.getMaplibreMap(); }, ready };
    } catch { /* fall back */ }
  }
  const tl = tileLayer().addTo(lmap);
  return { layer: tl, ready: new Promise((res) => { tl.once('load', res); setTimeout(res, 6000); }) };
}
function tileLayer() {
  return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19, crossOrigin: true,
  });
}
function ensureMap() {
  if (map) return;
  if (!window.L) { $('#map').innerHTML = '<p class="map-error">지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>'; return; }
  map = L.map('map', { zoomControl: true, worldCopyJump: true });
  addBaseLayer(map);
  markerLayer = L.layerGroup().addTo(map);
  map.on('click', onMapClick);
  map.on('moveend', () => {
    const t = trip();
    if (!t || !map) return;
    const c = map.getCenter();
    t.mapView = { lat: +c.lat.toFixed(5), lng: +c.lng.toFixed(5), zoom: map.getZoom() };
    save();
  });
  refreshMarkers();
  fitTrip(true);
}
function destroyMap() {
  if (map) { map.remove(); map = null; markerLayer = null; markers.clear(); }
}
async function fitTrip(useSaved) {
  const t = trip();
  if (!map || !t) return;
  const pts = t.places.filter(hasLL).map((p) => [p.lat, p.lng]);
  if (useSaved && t.mapView) { map.setView([t.mapView.lat, t.mapView.lng], t.mapView.zoom); return; }
  if (pts.length) { map.fitBounds(pts, { padding: [50, 50], maxZoom: 15 }); return; }
  map.setView([30, 125], 3);
  if (t.destination) {
    try {
      const r = await geocode(t.destination);
      if (r[0] && map && ui.tripId === t.id) map.setView([r[0].lat, r[0].lng], 12);
    } catch { /* offline */ }
  }
}
function popupHTML(p) {
  const k = KINDS[p.kind];
  const meta = [p.status, p.cuisine, p.area, p.price].filter(Boolean).map(esc).join(' · ');
  const url = safeUrl(p.link);
  return `
    <div class="pop">
      <small class="pop-kind" style="color:${k.color}">${k.icon} ${k.label}</small>
      <b>${esc(p.name)}</b>
      ${meta ? `<span class="pop-meta">${meta}</span>` : ''}
      ${p.rating ? `<span class="stars">${stars(p.rating)}</span>` : ''}
      ${p.memo ? `<p>${esc(p.memo)}</p>` : ''}
      <div class="pop-actions">
        ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">링크 ↗</a>` : ''}
        <a href="https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}" target="_blank" rel="noopener">구글맵 ↗</a>
        <span class="spacer"></span>
        <button type="button" data-action="edit-place" data-id="${p.id}">편집</button>
        <button type="button" data-action="pick-place" data-id="${p.id}">이동</button>
      </div>
    </div>`;
}
function refreshMarkers() {
  if (!map) return;
  markerLayer.clearLayers();
  markers.clear();
  const route = ui.mapDay ? dayRoute(ui.mapDay) : [];
  const inRoute = new Set(route.map((r) => r.place.id));
  trip().places.filter((p) => hasLL(p) && (ui.mapKinds.has(p.kind) || inRoute.has(p.id)) && !inRoute.has(p.id)).forEach((p) => {
    const m = L.marker([p.lat, p.lng], { icon: pinIcon(p.kind), title: p.name, riseOnHover: true, opacity: ui.mapDay ? 0.4 : 1 })
      .bindPopup(() => popupHTML(p), { minWidth: 200, maxWidth: 280 });
    m.addTo(markerLayer);
    markers.set(p.id, m);
  });
  if (route.length) {
    if (route.length > 1) L.polyline(route.map((r) => [r.place.lat, r.place.lng]), { color: '#2b2622', weight: 3, opacity: 0.7, dashArray: '6 8' }).addTo(markerLayer);
    route.forEach((r, i) => {
      const k = KINDS[r.place.kind] || KINDS.sight;
      const m = L.marker([r.place.lat, r.place.lng], {
        icon: L.divIcon({ className: 'pin-wrap', html: `<div class="pin route" style="--pc:${k.color}"><span>${i + 1}</span></div>`, iconSize: [34, 42], iconAnchor: [17, 40], popupAnchor: [0, -36] }),
        title: `${i + 1}. ${r.place.name}`, zIndexOffset: 1000,
      }).bindPopup(() => `<small class="pop-kind">${i + 1}번째${r.item.time ? ` · ${esc(r.item.time)}` : ''}</small>${popupHTML(r.place)}`, { minWidth: 200, maxWidth: 280 });
      m.addTo(markerLayer);
      if (!markers.has(r.place.id)) markers.set(r.place.id, m);
    });
  }
}
function onMapClick(e) {
  const ll = [+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)];
  if (ui.pick) {
    const p = findPlace(ui.pick);
    ui.pick = null;
    if (p) { p.lat = ll[0]; p.lng = ll[1]; changed(); toast(`'${p.name}' 위치를 지정했어요`); }
    updateHint();
    return;
  }
  showAddPopup(ll);
}
function showAddPopup(ll, info) {
  ui.clickLL = { lat: ll[0], lng: ll[1], name: info?.name || '', address: info?.address || '' };
  if (info) map.setView(ll, Math.max(map.getZoom(), 16));
  L.popup({ className: 'add-popup', minWidth: 220 })
    .setLatLng(ll)
    .setContent(`
      <div class="add-pop">
        ${info ? `<b>${esc(info.name)}</b><small>${esc(info.address)}</small>` : '<b>이 위치에 추가하기</b>'}
        <div class="add-kinds">${Object.entries(KINDS).map(([k, v]) => `<button type="button" data-action="add-place-at" data-kind="${k}">${v.icon} ${v.label}</button>`).join('')}</div>
      </div>`)
    .openOn(map);
}
function updateHint() {
  const el = $('#map-hint');
  if (!el) return;
  const p = ui.pick && findPlace(ui.pick);
  $('#map')?.classList.toggle('picking', !!p);
  el.classList.toggle('active', !!p);
  el.innerHTML = p
    ? `📌 지도를 클릭해 <b>${esc(p.name)}</b>의 위치를 정하세요 <button class="btn small ghost" data-action="cancel-pick">취소</button>`
    : '지도를 클릭하면 그 위치에 장소를 추가할 수 있어요';
}
function startPick(id) {
  ui.pick = id;
  closeModal();
  showTab('map');
  map?.closePopup();
  updateHint();
}
function focusPlace(id) {
  const p = findPlace(id);
  if (!p) return;
  if (!hasLL(p)) { startPick(id); return; }
  if (!ui.mapKinds.has(p.kind)) { ui.mapKinds.add(p.kind); renderKindFilter(); renderPinList(); refreshMarkers(); }
  showTab('map');
  setTimeout(() => {
    if (!map) return;
    map.setView([p.lat, p.lng], Math.max(map.getZoom(), 15));
    markers.get(id)?.openPopup();
  }, 30);
}
async function mapSearch() {
  const q = $('#geo-q').value.trim();
  const box = $('#geo-results');
  if (!q) return;
  box.innerHTML = '<p class="muted small">검색 중…</p>';
  try {
    ui.geoResults = await searchPlaces(q);
    box.innerHTML = ui.geoResults.length
      ? `<ul class="results">${ui.geoResults.map((r, i) => `<li><button data-action="geo-pick" data-i="${i}"><b>${esc(r.name)}</b><small>${esc(r.address)}</small></button></li>`).join('')}</ul><button class="link-btn" data-action="geo-clear">결과 닫기</button>`
      : NO_RESULT;
    if (ui.geoResults.length === 1 && map) showAddPopup([ui.geoResults[0].lat, ui.geoResults[0].lng], ui.geoResults[0]);
  } catch (e) {
    box.innerHTML = searchErrorHTML(e);
  }
}
function renderKindFilter() {
  const c = placeCounts(trip());
  $('#kind-filter').innerHTML = Object.entries(KINDS).map(([k, v]) =>
    `<button class="chip ${ui.mapKinds.has(k) ? 'on' : ''}" style="--pc:${v.color}" data-action="toggle-kind" data-kind="${k}">${v.icon} ${v.label} <i>${c[k]}</i></button>`).join('');
}
function renderPinList() {
  const t = trip();
  const groups = Object.keys(KINDS).filter((k) => ui.mapKinds.has(k)).map((k) => {
    const v = KINDS[k];
    const items = t.places.filter((p) => p.kind === k);
    return `
      <div class="pin-group">
        <h4><span>${v.icon} ${v.label}</span><button class="mini" data-action="add-place" data-kind="${k}" title="${v.label} 추가">＋</button></h4>
        ${items.map((p) => `
          <div class="pin-item ${hasLL(p) ? '' : 'no-ll'}" data-action="focus-place" data-id="${p.id}" style="--pc:${v.color}">
            <span class="dot"></span>
            <div class="pin-text"><b>${esc(p.name)}</b><small>${esc([p.status, p.area || p.cuisine, hasLL(p) ? '' : '위치 미지정'].filter(Boolean).join(' · '))}</small></div>
            <button class="mini" data-action="edit-place" data-id="${p.id}" title="편집">✎</button>
          </div>`).join('') || '<p class="muted small pad">지도를 클릭하거나 ＋ 로 추가</p>'}
      </div>`;
  });
  $('#pin-list').innerHTML = groups.join('') || '<p class="muted small pad">위에서 표시할 분류를 선택하세요</p>';
}

/* ---------- 장소 폼 (관광지·숙소·맛집·지도메모 공통) ---------- */
function placeForm({ kind, place, draft }) {
  const t = trip();
  kind = kind || place?.kind || 'sight';
  const v = { ...(place || {}), ...(draft || {}) };
  const llText = () => (v.lat != null && v.lat !== '' ? `📍 ${(+v.lat).toFixed(5)}, ${(+v.lng).toFixed(5)}` : '위치 미지정 — 검색해서 고르거나, 저장 후 지도에서 지정할 수 있어요');
  openModal({
    title: `${KINDS[kind].icon} ${place ? `${KINDS[kind].label} 수정` : `${KINDS[kind].label} 추가`}`,
    wide: true,
    body: `
      <div class="kind-seg">${Object.entries(KINDS).map(([k, x]) => `<label><input type="radio" name="kind" value="${k}" ${k === kind ? 'checked' : ''}><span>${x.icon} ${x.label}</span></label>`).join('')}</div>
      <div class="grid">
        ${PLACE_FIELDS[kind].map((f) => fieldHTML(f, v[f[0]])).join('')}
        ${fieldHTML(['address', '주소', 'text', { wide: true }], v.address)}
        <div class="field wide loc">
          <span>위치</span>
          <div class="loc-row"><input id="loc-q" type="search" placeholder="장소명·주소·구글지도 링크로 위치 검색" value="${esc(place ? '' : v.name || '')}"><button type="button" class="btn small" data-action="loc-search">검색</button></div>
          <div id="loc-results"></div>
          <div class="loc-current"><span id="loc-text">${llText()}</span> <button type="button" class="link-btn" data-action="loc-clear" ${v.lat != null && v.lat !== '' ? '' : 'hidden'}>위치 지우기</button></div>
          <input type="hidden" name="lat" value="${esc(v.lat ?? '')}"><input type="hidden" name="lng" value="${esc(v.lng ?? '')}">
        </div>
      </div>`,
    footLeft: place ? `<button type="button" class="btn danger ghost" id="del-place">삭제</button>${hasLL(place) ? '' : '<button type="button" class="btn ghost" id="pick-place">📌 지도에서 위치 지정</button>'}` : '',
    onOpen: (form) => {
      form.querySelectorAll('input[name=kind]').forEach((r) => r.addEventListener('change', () => {
        placeForm({ kind: r.value, place, draft: formToObj(new FormData(form)) });
      }));
      $('#loc-q', form).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); locSearch(); } });
      $('#del-place', form)?.addEventListener('click', () => { closeModal(); deletePlace(place.id); });
      $('#pick-place', form)?.addEventListener('click', () => startPick(place.id));
      // 지도 클릭으로 연 경우: 주소/이름 자동 채우기
      if (!place && v.lat != null && !v.address && !draft?.address) {
        reverseGeocode(v.lat, v.lng).then((r) => {
          if (!form.isConnected) return;
          const a = form.elements.address, n = form.elements.name;
          if (a && !a.value) a.value = r.address;
          if (n && !n.value && r.name) n.value = r.name;
        }).catch(() => {});
      }
    },
    onSubmit: (fd) => {
      const o = formToObj(fd);
      if (!o.name) return false;
      o.lat = o.lat === '' ? null : +o.lat;
      o.lng = o.lng === '' ? null : +o.lng;
      if ('rating' in o) o.rating = +o.rating || 0;
      // 종류가 바뀌면 그 종류에 없는 필드는 정리
      const keep = new Set(['kind', 'name', 'address', 'lat', 'lng', ...PLACE_FIELDS[o.kind].map((f) => f[0])]);
      let target = place;
      if (target) {
        Object.keys(target).forEach((key) => { if (!keep.has(key) && !['id', 'createdAt'].includes(key)) delete target[key]; });
        Object.assign(target, o);
      } else {
        target = { id: uid(), createdAt: Date.now(), ...o };
        t.places.push(target);
      }
      map?.closePopup();
      changed();
      toast(place ? '저장했어요' : `${KINDS[o.kind].label}에 추가했어요`);
    },
  });
}
async function locSearch() {
  const form = $('#modal-form');
  const q = $('#loc-q', form).value.trim() || form.elements.name?.value.trim();
  const box = $('#loc-results', form);
  if (!q) return;
  box.innerHTML = '<p class="muted small">검색 중…</p>';
  try {
    ui.locResults = await searchPlaces(q);
    box.innerHTML = ui.locResults.length
      ? `<ul class="results">${ui.locResults.map((r, i) => `<li><button type="button" data-action="loc-pick" data-i="${i}"><b>${esc(r.name)}</b><small>${esc(r.address)}</small></button></li>`).join('')}</ul>`
      : NO_RESULT;
  } catch (e) {
    box.innerHTML = searchErrorHTML(e);
  }
}
function setFormLL(r) {
  const form = $('#modal-form');
  form.elements.lat.value = r ? r.lat : '';
  form.elements.lng.value = r ? r.lng : '';
  $('#loc-text', form).textContent = r ? `📍 ${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}` : '위치 미지정';
  $('[data-action=loc-clear]', form).hidden = !r;
  if (r) {
    if (!form.elements.address.value) form.elements.address.value = r.address;
    if (!form.elements.name.value) form.elements.name.value = r.name;
  }
  $('#loc-results', form).innerHTML = '';
}
function deletePlace(id) {
  const t = trip();
  const idx = t.places.findIndex((p) => p.id === id);
  if (idx < 0) return;
  const [p] = t.places.splice(idx, 1);
  map?.closePopup();
  changed();
  toast(`'${p.name}'을(를) 삭제했어요`, () => { t.places.splice(idx, 0, p); changed(); });
}

/* ---------- 숙소 / 맛집 리스트 ---------- */
function renderPlaceCards(kind) {
  const el = $(`#${kind}-list`);
  if (!el) return;
  const t = trip();
  const k = KINDS[kind];
  const f = ui.statusFilter[kind] || '전체';
  const all = t.places.filter((p) => p.kind === kind);
  const order = (p) => { const i = STATUS[kind].indexOf(p.status); return i < 0 ? 9 : i; };
  const prio = kind === 'stay' ? [1, 0, 2] : [1, 0, 2]; // 예약완료/꼭 가기 → 먼저
  const list = all.filter((p) => f === '전체' || p.status === f)
    .sort((a, b) => (prio[order(a)] ?? 9) - (prio[order(b)] ?? 9) || (b.rating || 0) - (a.rating || 0));
  const chips = ['전체', ...STATUS[kind]].map((s) => {
    const n = s === '전체' ? all.length : all.filter((p) => p.status === s).length;
    return `<button class="chip ${f === s ? 'on' : ''}" data-action="status-filter" data-kind="${kind}" data-status="${esc(s)}">${esc(s)} <i>${n}</i></button>`;
  }).join('');
  el.innerHTML = `
    <div class="panel-head">
      <h2>${k.icon} ${kind === 'stay' ? '숙소 추천 리스트' : '맛집 리스트'}</h2>
      <button class="btn primary" data-action="add-place" data-kind="${kind}">＋ ${k.label} 추가</button>
    </div>
    <div class="chips">${chips}</div>
    <div class="cards">${list.map(placeCard).join('') || `<p class="empty">${f === '전체' ? `아직 ${k.label}이(가) 없어요. 지도에서 클릭하거나 ＋ 버튼으로 추가해 보세요.` : '해당하는 항목이 없어요'}</p>`}</div>`;
}
function placeCard(p) {
  const meta = [p.cuisine, p.area, p.price].filter(Boolean).map(esc).join(' · ');
  const n = p.checkin && p.checkout ? daysBetween(p.checkin, p.checkout) : null;
  const url = safeUrl(p.link);
  const si = STATUS[p.kind].indexOf(p.status);
  return `
    <article class="card">
      <header><h3>${esc(p.name)}</h3>${p.status ? `<span class="badge s${si}">${esc(p.status)}</span>` : ''}</header>
      ${meta ? `<p class="meta">${meta}</p>` : ''}
      ${p.kind === 'stay' && p.checkin ? `<p class="meta">🗓 ${fmtD(p.checkin, false)} → ${fmtD(p.checkout, false)}${n > 0 ? ` · ${n}박` : ''}</p>` : ''}
      ${p.rating ? `<p class="stars">${stars(p.rating)}</p>` : ''}
      ${p.memo ? `<p class="memo">${esc(p.memo)}</p>` : ''}
      ${p.address ? `<p class="addr">${esc(p.address)}</p>` : ''}
      <footer>
        ${hasLL(p) ? `<button class="btn small ghost" data-action="focus-place" data-id="${p.id}">🗺 지도</button>` : `<button class="btn small ghost" data-action="pick-place" data-id="${p.id}">📌 위치 지정</button>`}
        ${url ? `<a class="btn small ghost" href="${esc(url)}" target="_blank" rel="noopener">🔗 링크</a>` : ''}
        <span class="spacer"></span>
        <button class="btn small ghost" data-action="edit-place" data-id="${p.id}">편집</button>
        <button class="btn small ghost danger" data-action="delete-place" data-id="${p.id}">삭제</button>
      </footer>
    </article>`;
}

/* ---------- 일정 (날짜별 시간표) ---------- */
function tripDays(t) {
  if (!t.startDate) return [];
  const end = t.endDate && t.endDate >= t.startDate ? t.endDate : t.startDate;
  const n = Math.min(daysBetween(t.startDate, end), 60);
  return Array.from({ length: n + 1 }, (_, i) => addDays(t.startDate, i));
}
const byTime = (a, b) => (a.time || '99:99').localeCompare(b.time || '99:99') || (a.createdAt || 0) - (b.createdAt || 0);
function dayItems(date) {
  return trip().itinerary.filter((x) => x.date === date).sort(byTime);
}
/** 그날 일정 중 위치가 있는 장소들 (시간 순) → 지도 동선 */
function dayRoute(date) {
  return dayItems(date).map((item) => ({ item, place: item.placeId && findPlace(item.placeId) })).filter((r) => r.place && hasLL(r.place));
}
/** 항공편 · 예약완료 숙소에서 자동으로 보여주는 일정 */
function autoItems(t, date) {
  const out = [];
  t.flights.forEach((f) => {
    const d = (f.depart || '').slice(0, 10), a = (f.arrive || '').slice(0, 10);
    const no = [f.airline, f.flightNo].filter(Boolean).join(' ');
    if (d === date) out.push({ time: fmtDT(f.depart).time, title: `✈️ ${f.from || ''} → ${f.to || ''} 출발`, sub: no });
    if (a === date) out.push({ time: fmtDT(f.arrive).time, title: `✈️ ${f.to || ''} 도착`, sub: no });
  });
  t.places.filter((p) => p.kind === 'stay' && p.status === '예약완료').forEach((p) => {
    if (p.checkin === date) out.push({ time: '', title: `🏨 체크인 · ${p.name}`, sub: '' });
    if (p.checkout === date) out.push({ time: '', title: `🏨 체크아웃 · ${p.name}`, sub: '' });
  });
  return out;
}
function renderItinerary() {
  const el = $('#plan-board');
  if (!el) return;
  const t = trip();
  const days = tripDays(t);
  if (!days.length) {
    el.innerHTML = `<div class="panel-head"><h2>🗓 일정</h2></div>
      <p class="empty">여행 날짜를 먼저 정해 주세요. <button class="btn small" data-action="edit-trip">✎ 여행 정보</button></p>`;
    return;
  }
  const extra = [...new Set(t.itinerary.map((x) => x.date).filter((d) => !days.includes(d)))].sort();
  const placeOpts = t.places.map((p) => `<option value="${esc(p.name)}">${esc(KINDS[p.kind]?.label || '')}</option>`).join('');
  const dayHTML = (date, i) => {
    const items = [
      ...autoItems(t, date).map((x) => ({ ...x, auto: true })),
      ...dayItems(date),
    ].sort(byTime);
    const routeN = dayRoute(date).length;
    let n = 0;
    const rows = items.map((x) => {
      if (x.auto) return `<li class="it auto"><span class="it-time">${esc(x.time)}</span><div class="it-body"><b>${esc(x.title)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</div></li>`;
      const p = x.placeId && findPlace(x.placeId);
      const num = p && hasLL(p) ? ++n : 0;
      const k = p ? KINDS[p.kind] : null;
      return `<li class="it ${x.done ? 'done' : ''}">
        <span class="it-time">${esc(x.time)}</span>
        <div class="it-body" data-action="it-edit" data-id="${x.id}" title="클릭해서 수정">
          <b>${num ? `<span class="it-num" style="--pc:${k.color}">${num}</span>` : k ? `${k.icon} ` : ''}${esc(x.title || p?.name || '')}</b>
          ${x.memo ? `<small>${esc(x.memo)}</small>` : ''}
        </div>
        <span class="it-actions">
          ${p && hasLL(p) ? `<button class="mini" data-action="focus-place" data-id="${p.id}" title="지도에서 보기">🗺</button>` : ''}
          <button class="mini" data-action="it-del" data-id="${x.id}" title="삭제">✕</button>
        </span>
      </li>`;
    }).join('');
    return `
      <section class="day">
        <header>
          <h3>${i >= 0 ? `${i + 1}일차` : '기타'} <small>${fmtD(date, false)}</small></h3>
          ${routeN ? `<button class="btn small ghost" data-action="day-map" data-date="${date}">🗺 동선 보기</button>` : ''}
        </header>
        <ol class="day-items">${rows || '<li class="it-empty">아직 일정이 없어요</li>'}</ol>
        <div class="it-add">
          <input type="time" class="it-time-in" data-date="${date}" aria-label="시간">
          <input class="it-title-in" id="it-in-${date}" data-date="${date}" list="place-names" placeholder="일정 또는 저장한 장소 이름 (Enter)">
          <button class="btn small" data-action="it-add" data-date="${date}">추가</button>
        </div>
      </section>`;
  };
  el.innerHTML = `
    <div class="panel-head">
      <h2>🗓 일정</h2>
      <p class="muted small">저장한 장소 이름을 고르면 지도에 그날 동선이 번호로 표시돼요</p>
    </div>
    <datalist id="place-names">${placeOpts}</datalist>
    <div class="days">${days.map(dayHTML).join('')}${extra.map((d) => dayHTML(d, -1)).join('')}</div>`;
}
function addItin(date) {
  const t = trip();
  const tIn = $(`.it-time-in[data-date="${date}"]`), nIn = $(`.it-title-in[data-date="${date}"]`);
  const title = nIn.value.trim();
  if (!title) { nIn.focus(); return; }
  const p = t.places.find((x) => x.name === title);
  t.itinerary.push({ id: uid(), date, time: tIn.value, title: p ? '' : title, placeId: p?.id || '', memo: '', createdAt: Date.now() });
  ui.focusAfter = `#it-in-${date}`;
  changed();
}
function itinForm(x) {
  const t = trip();
  const days = tripDays(t);
  const dayOpts = [...new Set([...days, x.date])].map((d) => `<option value="${d}" ${d === x.date ? 'selected' : ''}>${days.includes(d) ? `${days.indexOf(d) + 1}일차 · ` : ''}${fmtD(d, false)}</option>`).join('');
  const placeOpts = `<option value="">— 연결 안 함</option>` + t.places.map((p) => `<option value="${p.id}" ${p.id === x.placeId ? 'selected' : ''}>${KINDS[p.kind].icon} ${esc(p.name)}${hasLL(p) ? '' : ' (위치 없음)'}</option>`).join('');
  openModal({
    title: '일정 수정',
    body: `<div class="grid">
        <label class="field"><span>날짜</span><select name="date">${dayOpts}</select></label>
        <label class="field"><span>시간</span><input type="time" name="time" value="${esc(x.time)}"></label>
        <label class="field wide"><span>장소 연결 (지도 동선)</span><select name="placeId">${placeOpts}</select></label>
        ${fieldHTML(['title', '제목 (비우면 장소 이름)', 'text', { wide: true }], x.title)}
        ${fieldHTML(['memo', '메모', 'textarea', { wide: true }], x.memo)}
      </div>`,
    footLeft: `<button type="button" class="btn ghost danger" data-action="it-del" data-id="${x.id}">삭제</button>`,
    onSubmit: (fd) => {
      const o = formToObj(fd);
      if (!o.title && !o.placeId) { toast('제목이나 장소 중 하나는 있어야 해요'); return false; }
      Object.assign(x, o);
      changed();
    },
  });
}
function setMapDay(date) {
  ui.mapDay = date || null;
  showTab('map');
  renderDayFilter();
  refreshMarkers();
  const pts = ui.mapDay ? dayRoute(ui.mapDay).map((r) => [r.place.lat, r.place.lng]) : [];
  if (map && pts.length) setTimeout(() => map.fitBounds(pts, { padding: [60, 60], maxZoom: 15 }), 30);
}
function renderDayFilter() {
  const el = $('#day-filter');
  if (!el) return;
  const t = trip();
  const days = tripDays(t).filter((d) => dayRoute(d).length);
  if (!days.length) { el.innerHTML = ''; ui.mapDay = null; return; }
  const all = tripDays(t);
  const route = ui.mapDay ? dayRoute(ui.mapDay) : [];
  el.innerHTML = `
    <div class="day-filter">
      <span class="muted small">동선</span>
      <button class="chip ${ui.mapDay ? '' : 'on'}" data-action="map-day" data-date="">전체</button>
      ${days.map((d) => `<button class="chip ${ui.mapDay === d ? 'on' : ''}" data-action="map-day" data-date="${d}">${all.indexOf(d) + 1}일차</button>`).join('')}
    </div>
    ${route.length ? `<ol class="route-list">${route.map((r) => `<li data-action="focus-place" data-id="${r.place.id}"><span class="it-num" style="--pc:${KINDS[r.place.kind].color}"></span><b>${esc(r.item.title || r.place.name)}</b>${r.item.time ? `<small>${esc(r.item.time)}</small>` : ''}</li>`).join('')}</ol>` : ''}`;
}

/* ---------- 체크리스트 · 짐 리스트 ---------- */
function renderList(kind) {
  const el = $(`#${kind}-board`);
  if (!el) return;
  const t = trip();
  const L0 = LISTS[kind];
  const items = t[kind];
  const done = items.filter((x) => x.done).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;
  const hide = ui.hideDone[kind];
  const groups = t[kind + 'Groups'];
  el.innerHTML = `
    <div class="panel-head">
      <h2>${L0.icon} ${L0.title}</h2>
      <div class="list-tools">
        <button class="btn small ghost" data-action="li-hide" data-kind="${kind}">${hide ? '완료 항목 보기' : '완료 항목 숨기기'}</button>
        ${kind === 'packing' ? `<button class="btn small ghost" data-action="li-reset" data-kind="${kind}" title="돌아올 때 다시 짐 쌀 때">↺ 모두 체크 해제</button>` : ''}
        <button class="btn small" data-action="li-group-add" data-kind="${kind}">＋ 그룹</button>
      </div>
    </div>
    <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
    <p class="progress-text">${done} / ${items.length} 완료${pct === 100 && items.length ? ' 🎉' : ''}</p>
    <div class="list-groups">${groups.map((g, gi) => {
      const gItems = items.filter((x) => x.group === g);
      const gDone = gItems.filter((x) => x.done).length;
      const shown = hide ? gItems.filter((x) => !x.done) : gItems;
      return `
        <section class="list-group">
          <h3><span>${esc(g)}</span> <i>${gDone}/${gItems.length}</i><span class="spacer"></span>
            <button class="mini" data-action="li-group-edit" data-kind="${kind}" data-gi="${gi}" title="그룹 이름 바꾸기 / 삭제">✎</button></h3>
          <ul>${shown.map((x) => `
            <li class="li ${x.done ? 'done' : ''}">
              <button class="ck" data-action="li-toggle" data-kind="${kind}" data-id="${x.id}" aria-pressed="${x.done}" aria-label="${x.done ? '완료 취소' : '완료'}">${x.done ? '✓' : ''}</button>
              <span class="li-text" data-action="li-edit" data-kind="${kind}" data-id="${x.id}" title="클릭해서 수정">${esc(x.text)}</span>
              <button class="mini li-del" data-action="li-del" data-kind="${kind}" data-id="${x.id}" title="삭제">✕</button>
            </li>`).join('')}${hide && gDone && !shown.length ? '<li class="muted small li-all">모두 완료 ✓</li>' : ''}</ul>
          <input class="li-add" id="li-add-${kind}-${gi}" data-kind="${kind}" data-gi="${gi}" placeholder="＋ ${L0.hint}">
        </section>`;
    }).join('')}</div>`;
}
function listItem(kind, id) { return trip()[kind].find((x) => x.id === id); }
function addListItem(kind, gi) {
  const t = trip();
  const inp = $(`#li-add-${kind}-${gi}`);
  const text = inp.value.trim();
  if (!text) return;
  t[kind].push({ id: uid(), group: t[kind + 'Groups'][gi], text, done: false });
  ui.focusAfter = `#li-add-${kind}-${gi}`;
  changed();
}
function listItemForm(kind, x) {
  const t = trip();
  openModal({
    title: '항목 수정',
    body: `<div class="grid">
        ${fieldHTML(['text', '내용', 'text', { required: true, wide: true }], x.text)}
        ${fieldHTML(['group', '그룹', 'select', { options: t[kind + 'Groups'] }], x.group)}
      </div>`,
    footLeft: `<button type="button" class="btn ghost danger" data-action="li-del" data-kind="${kind}" data-id="${x.id}">삭제</button>`,
    onSubmit: (fd) => { Object.assign(x, formToObj(fd)); changed(); },
  });
}
function groupForm(kind, gi) {
  const t = trip();
  const key = kind + 'Groups';
  const old = gi == null ? '' : t[key][gi];
  openModal({
    title: gi == null ? '그룹 추가' : '그룹 수정',
    body: `<div class="grid">${fieldHTML(['name', '그룹 이름', 'text', { required: true, wide: true, placeholder: '예: 아이 준비물' }], old)}</div>`,
    footLeft: gi == null ? '' : `<button type="button" class="btn ghost danger" id="group-del">그룹 삭제</button>`,
    onOpen: (form) => {
      $('#group-del', form)?.addEventListener('click', () => {
        const n = t[kind].filter((x) => x.group === old).length;
        if (!confirm(`'${old}' 그룹${n ? `과 항목 ${n}개` : ''}를 삭제할까요?`)) return;
        t[key].splice(gi, 1);
        t[kind] = t[kind].filter((x) => x.group !== old);
        closeModal();
        changed();
      });
    },
    onSubmit: (fd) => {
      const name = formToObj(fd).name;
      if (!name) return false;
      if (name !== old && t[key].includes(name)) { toast('같은 이름의 그룹이 있어요'); return false; }
      if (gi == null) t[key].push(name);
      else { t[key][gi] = name; t[kind].forEach((x) => { if (x.group === old) x.group = name; }); }
      changed();
    },
  });
}

/* ---------- 미니 메모 ---------- */
function renderMemos() {
  const el = $('#memo-board');
  if (!el) return;
  const t = trip();
  const cats = t.memoCategories;
  if (ui.memoCat !== '전체' && !cats.includes(ui.memoCat)) ui.memoCat = '전체';
  const counts = {};
  t.memos.forEach((m) => { counts[m.category] = (counts[m.category] || 0) + 1; });
  const list = t.memos.filter((m) => ui.memoCat === '전체' || m.category === ui.memoCat)
    .sort((a, b) => (b.pinned - a.pinned) || (a.done - b.done) || (b.createdAt - a.createdAt));
  const defCat = ui.memoCat !== '전체' ? ui.memoCat : cats[0];
  el.innerHTML = `
    <div class="panel-head">
      <h2>📝 미니 메모</h2>
      <button class="btn ghost small" data-action="manage-cats">분류 관리</button>
    </div>
    <div class="chips">${['전체', ...cats].map((c) => `<button class="chip ${ui.memoCat === c ? 'on' : ''}" data-action="memo-cat" data-cat="${esc(c)}">${esc(c)} <i>${c === '전체' ? t.memos.length : counts[c] || 0}</i></button>`).join('')}</div>
    <div class="memo-add" style="--nc:${ui.memoColor}">
      <select id="memo-cat-sel" aria-label="분류">${cats.map((c) => `<option ${c === defCat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <textarea id="memo-text" rows="2" placeholder="메모를 적고 Enter ↵  (줄바꿈은 Shift+Enter)"></textarea>
      <div class="colors">${MEMO_COLORS.map((c) => `<button class="color ${c === ui.memoColor ? 'on' : ''}" style="--nc:${c}" data-action="memo-color" data-color="${c}" aria-label="색상"></button>`).join('')}</div>
      <button class="btn primary" data-action="memo-add">추가</button>
    </div>
    <div class="memo-grid">${list.map(noteHTML).join('') || '<p class="empty">아직 메모가 없어요. 준비물, 할 일, 교통 팁 등을 적어 보세요.</p>'}</div>`;
  $('#memo-text').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); addMemo(); }
  });
}
function noteHTML(m) {
  return `
    <div class="note ${m.done ? 'done' : ''} ${m.pinned ? 'pinned' : ''}" style="--nc:${safeColor(m.color, MEMO_COLORS[0])}">
      <header>
        <span class="tag">${esc(m.category)}</span>
        <span class="note-actions">
          <button data-action="memo-pin" data-id="${m.id}" title="고정">${m.pinned ? '📌' : '📍'}</button>
          <button data-action="memo-done" data-id="${m.id}" title="완료 표시">${m.done ? '☑︎' : '☐'}</button>
          <button data-action="memo-del" data-id="${m.id}" title="삭제">✕</button>
        </span>
      </header>
      <p data-action="memo-edit" data-id="${m.id}" title="클릭해서 수정">${esc(m.text)}</p>
    </div>`;
}
function addMemo() {
  const t = trip();
  const text = $('#memo-text').value.trim();
  if (!text) return;
  t.memos.push({ id: uid(), category: $('#memo-cat-sel').value, text, color: ui.memoColor, pinned: false, done: false, createdAt: Date.now() });
  changed();
  $('#memo-text')?.focus();
}
function memoForm(m) {
  const t = trip();
  openModal({
    title: '메모 수정',
    body: `
      <div class="grid">
        ${fieldHTML(['category', '분류', 'select', { options: t.memoCategories.includes(m.category) ? t.memoCategories : [m.category, ...t.memoCategories] }], m.category)}
        <div class="field"><span>색상</span><div class="swatches">${MEMO_COLORS.map((c) => `<label class="swatch" style="--s:${c}"><input type="radio" name="color" value="${c}" ${c === m.color ? 'checked' : ''}><i></i></label>`).join('')}</div></div>
        ${fieldHTML(['text', '내용', 'textarea'], m.text)}
      </div>`,
    onSubmit: (fd) => {
      const o = formToObj(fd);
      if (!o.text) return false;
      Object.assign(m, o);
      changed();
    },
  });
}
function catForm() {
  const t = trip();
  openModal({
    title: '메모 분류 관리',
    body: `
      <p class="muted small">이름을 바꾸거나 칸을 비우면 삭제돼요. 삭제된 분류의 메모는 첫 번째 분류로 옮겨집니다.</p>
      <div class="cat-rows">
        ${t.memoCategories.map((c) => `<input name="cat" data-orig="${esc(c)}" value="${esc(c)}">`).join('')}
        <input name="cat" data-orig="" placeholder="＋ 새 분류">
        <input name="cat" data-orig="" placeholder="＋ 새 분류">
      </div>`,
    onSubmit: (fd, form) => {
      const next = [], rename = {};
      $$('input[name=cat]', form).forEach((r) => {
        const val = r.value.trim(), orig = r.dataset.orig;
        if (val && !next.includes(val)) next.push(val);
        if (orig) rename[orig] = val || null;
      });
      if (!next.length) next.push('기타');
      t.memos.forEach((m) => { if (m.category in rename) m.category = rename[m.category] || next[0]; });
      t.memoCategories = next;
      changed();
    },
  });
}

/* ==========================================================
   백업 / 가져오기
   ========================================================== */
function download(name, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function exportJSON() {
  download(`여행책-백업-${todayStr()}.json`, new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }));
  toast('백업 파일을 저장했어요');
}
$('#import-file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const trips = Array.isArray(data) ? data : data.trips;
    if (!Array.isArray(trips)) throw new Error('형식 오류');
    let added = 0, updated = 0, skipped = 0;
    trips.forEach((raw) => {
      if (!raw || typeof raw !== 'object' || !raw.id || !raw.title) { skipped++; return; }
      const t = normalizeTrip(raw);
      const i = db.trips.findIndex((x) => x.id === t.id);
      if (i < 0) { db.trips.push(t); added++; }
      else if ((t.updatedAt || 0) > (db.trips[i].updatedAt || 0)) { db.trips[i] = t; updated++; }
      else skipped++;
    });
    save();
    if (ui.view === 'shelf') showShelf(); else { ui.view = ''; route(); }
    toast(`가져오기 완료: 새 여행 ${added} · 업데이트 ${updated}${skipped ? ` · 건너뜀 ${skipped}` : ''}`);
  } catch {
    toast('올바른 여행책 백업 파일이 아니에요');
  }
});

/* ==========================================================
   PDF 내보내기 (인쇄 → PDF로 저장)
   ========================================================== */
function printHTML(t) {
  let n = 0;
  const num = new Map();
  ['stay', 'sight', 'food', 'note'].forEach((k) => t.places.filter((p) => p.kind === k && hasLL(p)).forEach((p) => num.set(p.id, ++n)));
  const sec = (title, html) => (html ? `<section class="p-sec"><h2>${title}</h2>${html}</section>` : '');
  const rows = (kind) => t.places.filter((p) => p.kind === kind).map((p) => {
    const meta = [p.cuisine, p.area, p.price, p.hours].filter(Boolean).map(esc).join(' · ');
    const nights = p.checkin && p.checkout ? daysBetween(p.checkin, p.checkout) : null;
    const url = safeUrl(p.link);
    return `
      <div class="p-item">
        <div class="p-num" style="--pc:${KINDS[kind].color}">${num.get(p.id) || '·'}</div>
        <div class="p-body">
          <h3>${esc(p.name)} ${p.status ? `<span class="p-badge">${esc(p.status)}</span>` : ''} ${p.rating ? `<span class="p-stars">${stars(p.rating)}</span>` : ''}</h3>
          ${meta ? `<p class="p-meta">${meta}</p>` : ''}
          ${kind === 'stay' && p.checkin ? `<p class="p-meta">${fmtD(p.checkin)} → ${fmtD(p.checkout)}${nights > 0 ? ` (${nights}박)` : ''}</p>` : ''}
          ${p.memo ? `<p class="p-memo">${esc(p.memo)}</p>` : ''}
          ${p.address ? `<p class="p-addr">${esc(p.address)}</p>` : ''}
          ${url ? `<p class="p-addr">${esc(url)}</p>` : ''}
        </div>
      </div>`;
  }).join('');
  const flights = sortedFlights(t);
  const memoCats = [...new Set([...t.memoCategories, ...t.memos.map((m) => m.category)])];
  const memoHTML = memoCats.map((c) => {
    const ms = t.memos.filter((m) => m.category === c).sort((a, b) => (b.pinned - a.pinned) || (a.createdAt - b.createdAt));
    return ms.length ? `<div class="p-memo-group"><h3>${esc(c)}</h3><ul>${ms.map((m) => `<li class="${m.done ? 'done' : ''}">${m.done ? '☑' : '☐'} ${esc(m.text)}</li>`).join('')}</ul></div>` : '';
  }).join('');
  const days = tripDays(t);
  const planHTML = days.map((d, i) => {
    const its = [...autoItems(t, d), ...dayItems(d).map((x) => {
      const p = x.placeId && findPlace(x.placeId);
      return { time: x.time, title: `${p ? KINDS[p.kind].icon + ' ' : ''}${x.title || p?.name || ''}`, sub: x.memo };
    })].sort(byTime);
    return its.length ? `<div class="p-memo-group"><h3>${i + 1}일차 · ${fmtD(d, false)}</h3><ul>${its.map((x) => `<li>${x.time ? `<b>${esc(x.time)}</b> ` : ''}${esc(x.title)}${x.sub ? ` <small>— ${esc(x.sub)}</small>` : ''}</li>`).join('')}</ul></div>` : '';
  }).join('');
  const listHTML = (kind) => t[kind + 'Groups'].map((g) => {
    const xs = t[kind].filter((x) => x.group === g);
    return xs.length ? `<div class="p-memo-group"><h3>${esc(g)}</h3><ul>${xs.map((x) => `<li class="${x.done ? 'done' : ''}">${x.done ? '☑' : '☐'} ${esc(x.text)}</li>`).join('')}</ul></div>` : '';
  }).join('');
  return `
    <div class="p-cover" style="--c:${t.color}">
      <div class="p-emoji">${esc(t.emoji || '✈️')}</div>
      <div><h1>${esc(t.title)}</h1><p>${esc(t.destination || '')}${t.destination ? ' · ' : ''}${fmtRange(t.startDate, t.endDate)}</p></div>
    </div>
    ${sec('✈ 항공편', flights.length ? `<table class="p-table"><thead><tr><th>구분</th><th>편명</th><th>출발</th><th>도착</th><th>예약 / 좌석</th></tr></thead><tbody>${flights.map((f) => {
      const d = fmtDT(f.depart), a = fmtDT(f.arrive);
      return `<tr><td>${esc(f.type)}</td><td>${esc([f.airline, f.flightNo].filter(Boolean).join(' '))}</td><td><b>${esc(f.from)}</b> ${d.date} ${d.time}</td><td><b>${esc(f.to)}</b> ${a.date} ${a.time}</td><td>${esc([f.bookingRef, f.seat].filter(Boolean).join(' / '))}${f.memo ? `<br><small>${esc(f.memo)}</small>` : ''}</td></tr>`;
    }).join('')}</tbody></table>` : '')}
    ${sec('🗓 일정', planHTML)}
    ${n ? `<section class="p-sec"><h2>🗺 지도</h2><div id="print-map"></div><p class="p-legend">${Object.values(KINDS).map((k) => `<span style="--pc:${k.color}">${k.label}</span>`).join('')}</p></section>` : ''}
    ${sec('🏨 숙소', rows('stay'))}
    ${sec('📍 관광지', rows('sight'))}
    ${sec('🍜 맛집', rows('food'))}
    ${sec('✏️ 지도 메모', rows('note'))}
    ${sec('✅ 체크리스트', listHTML('checklist'))}
    ${sec('🧳 짐 리스트', listHTML('packing'))}
    ${sec('📝 메모', memoHTML)}
    ${t.notepads.filter((p) => p.text.trim()).map((p) =>
      sec(`📓 ${esc(p.title || '메모장')}`, `<p class="p-memo">${esc(p.text.trim())}</p>`)).join('')}
    <footer class="p-foot">여행책 · ${fmtD(todayStr())} 출력</footer>`;
}
async function exportPDF() {
  const t = trip();
  const root = $('#print-root');
  cleanupPrint();
  root.innerHTML = printHTML(t);
  const pts = t.places.filter(hasLL);
  if (window.L && pts.length) {
    toast('지도를 준비하는 중…');
    printMap = L.map('print-map', { zoomControl: false, fadeAnimation: false, zoomAnimation: false, markerZoomAnimation: false, inertia: false });
    let n = 0;
    ['stay', 'sight', 'food', 'note'].forEach((k) => t.places.filter((p) => p.kind === k && hasLL(p)).forEach((p) => {
      n++;
      L.marker([p.lat, p.lng], { icon: L.divIcon({ className: 'pnum-wrap', html: `<div class="pnum" style="--pc:${KINDS[k].color}">${n}</div>`, iconSize: [22, 22], iconAnchor: [11, 11] }) }).addTo(printMap);
    }));
    printMap.fitBounds(pts.map((p) => [p.lat, p.lng]), { padding: [30, 30], maxZoom: 15 });
    const base = addBaseLayer(printMap, { preserveDrawingBuffer: true, interactive: false, fadeDuration: 0 });
    await base.ready;
    // 인쇄 시 WebGL 화면이 빠지는 브라우저가 있어서 이미지로 바꿔 끼움
    if (base.gm) {
      try {
        const c = base.gm.getCanvas();
        const img = new Image();
        img.src = c.toDataURL('image/png');
        img.className = 'print-gl-img';
        img.style.cssText = `position:absolute;left:0;top:0;width:${c.style.width};height:${c.style.height}`;
        c.after(img);
        c.style.visibility = 'hidden';
      } catch { /* 그대로 인쇄 */ }
    }
  }
  const prevTitle = document.title;
  document.title = `${t.title} - 여행책`; // 저장 시 기본 파일명
  window.print();
  setTimeout(() => { document.title = prevTitle; }, 500);
}
function cleanupPrint() {
  if (printMap) { printMap.remove(); printMap = null; }
  $('#print-root').innerHTML = '';
}
window.addEventListener('afterprint', () => setTimeout(cleanupPrint, 300));

/* ==========================================================
   샘플 여행
   ========================================================== */
function sampleTrip() {
  const s = addDays(todayStr(), 24), e = addDays(s, 4);
  const id = uid;
  return normalizeTrip({
    id: id(), title: '도쿄 겨울 여행 (샘플)', destination: '일본 도쿄', emoji: '🗼', color: '#c8553d', status: 'planning',
    startDate: s, endDate: e, createdAt: Date.now(), updatedAt: Date.now(),
    flights: [
      { id: id(), type: '출국', airline: '대한항공', flightNo: 'KE703', from: 'ICN', to: 'NRT', depart: `${s}T09:00`, arrive: `${s}T11:25`, bookingRef: 'ABC123', seat: '32A', terminal: 'T2', memo: '위탁수하물 23kg' },
      { id: id(), type: '귀국', airline: '대한항공', flightNo: 'KE704', from: 'NRT', to: 'ICN', depart: `${e}T13:00`, arrive: `${e}T15:40`, bookingRef: 'ABC123', seat: '30C', terminal: '', memo: '' },
    ],
    places: [
      { id: id(), kind: 'stay', name: '신주쿠 프린스 호텔', status: '예약완료', area: '신주쿠', price: '₩180,000', checkin: s, checkout: e, rating: 4, link: '', memo: '세이부신주쿠역 바로 위. 조식 불포함.', address: '도쿄도 신주쿠구 가부키초', lat: 35.6946, lng: 139.7006 },
      { id: id(), kind: 'stay', name: '아사쿠사 게스트하우스', status: '후보', area: '아사쿠사', price: '₩90,000', rating: 3, memo: '저렴하지만 공용 욕실', address: '도쿄도 다이토구 아사쿠사', lat: 35.7119, lng: 139.7967 },
      { id: id(), kind: 'sight', name: '센소지', status: '꼭 가기', hours: '06:00–17:00 · 무료', memo: '아침 일찍 가면 한적함', address: '도쿄도 다이토구 아사쿠사 2-3-1', lat: 35.7148, lng: 139.7967 },
      { id: id(), kind: 'sight', name: '시부야 스카이', status: '가고싶음', hours: '10:00–22:30 · ¥2,500', memo: '일몰 시간대 예약 필수!', address: '도쿄도 시부야구 시부야 2-24-12', lat: 35.6585, lng: 139.7022 },
      { id: id(), kind: 'sight', name: '메이지 신궁', status: '가고싶음', address: '도쿄도 시부야구 요요기카미조노초 1-1', lat: 35.6764, lng: 139.6993 },
      { id: id(), kind: 'food', name: '이치란 시부야점', status: '꼭 가기', cuisine: '라멘', area: '시부야', price: '¥1,200', rating: 4, memo: '24시간 · 웨이팅 있음', lat: 35.6614, lng: 139.7010 },
      { id: id(), kind: 'food', name: '츠키지 장외시장', status: '가고싶음', cuisine: '해산물 · 시장', area: '츠키지', price: '¥2,000~', rating: 0, memo: '아침 일찍! 계란말이, 참치', lat: 35.6655, lng: 139.7707 },
      { id: id(), kind: 'note', name: '스이카 충전', memo: '공항 JR역에서 웰컴 스이카 구매', lat: 35.7647, lng: 140.3863 },
    ],
    memoCategories: [...DEFAULT_MEMO_CATS],
    memos: [
      { id: id(), category: '준비물', text: '돼지코 어댑터 (일본은 110V 11자)', color: MEMO_COLORS[0], pinned: true, done: false, createdAt: Date.now() - 5000 },
      { id: id(), category: '준비물', text: '보조배터리, 상비약', color: MEMO_COLORS[0], pinned: false, done: true, createdAt: Date.now() - 4000 },
      { id: id(), category: '할 일', text: '시부야 스카이 일몰 시간 예약하기', color: MEMO_COLORS[1], pinned: false, done: false, createdAt: Date.now() - 3000 },
      { id: id(), category: '교통', text: '나리타 → 신주쿠: 나리타 익스프레스 약 80분\n왕복권이 더 저렴', color: MEMO_COLORS[3], pinned: false, done: false, createdAt: Date.now() - 2000 },
      { id: id(), category: '예산', text: '엔화 5만엔 환전 / 트래블카드 충전', color: MEMO_COLORS[2], pinned: false, done: false, createdAt: Date.now() - 1000 },
    ],
  });
}

/* ==========================================================
   이벤트 & 라우팅
   ========================================================== */
const actions = {
  'new-trip': () => tripForm(),
  'sample-trip': () => { const t = sampleTrip(); db.trips.push(t); save(); location.hash = `#/trip/${t.id}`; },
  'edit-trip': () => tripForm(trip()),
  'export-json': exportJSON,
  'import-json': () => $('#import-file').click(),
  'export-pdf': exportPDF,
  'tab': (d) => showTab(d.tab, !!d.top),
  'add-flight': () => flightForm(),
  'edit-flight': (d) => flightForm(trip().flights.find((f) => f.id === d.id)),
  'add-place': (d) => placeForm({ kind: d.kind }),
  'add-place-at': (d) => { const ll = ui.clickLL; map?.closePopup(); placeForm({ kind: d.kind, draft: ll }); },
  'edit-place': (d) => { map?.closePopup(); placeForm({ place: findPlace(d.id) }); },
  'delete-place': (d) => { const p = findPlace(d.id); if (p && confirm(`'${p.name}'을(를) 삭제할까요?`)) deletePlace(d.id); },
  'focus-place': (d) => focusPlace(d.id),
  'pick-place': (d) => startPick(d.id),
  'cancel-pick': () => { ui.pick = null; updateHint(); },
  'fit-all': () => fitTrip(false),
  'toggle-kind': (d) => {
    ui.mapKinds.has(d.kind) ? ui.mapKinds.delete(d.kind) : ui.mapKinds.add(d.kind);
    renderKindFilter(); renderPinList(); refreshMarkers();
  },
  'status-filter': (d) => { ui.statusFilter[d.kind] = d.status; renderPlaceCards(d.kind); },
  'geo-search': mapSearch,
  'geo-pick': (d) => { const r = ui.geoResults[+d.i]; if (r && map) showAddPopup([r.lat, r.lng], r); },
  'geo-clear': () => { $('#geo-results').innerHTML = ''; },
  'loc-search': locSearch,
  'loc-pick': (d) => setFormLL(ui.locResults[+d.i]),
  'loc-clear': () => setFormLL(null),
  'memo-cat': (d) => { ui.memoCat = d.cat; renderMemos(); },
  'memo-add': addMemo,
  'memo-color': (d, el) => {
    ui.memoColor = d.color;
    $$('.memo-add .color').forEach((b) => b.classList.toggle('on', b === el));
    $('.memo-add').style.setProperty('--nc', d.color);
  },
  'memo-pin': (d) => { const m = trip().memos.find((x) => x.id === d.id); m.pinned = !m.pinned; changed(); },
  'memo-done': (d) => { const m = trip().memos.find((x) => x.id === d.id); m.done = !m.done; changed(); },
  'memo-del': (d) => {
    const t = trip();
    const i = t.memos.findIndex((x) => x.id === d.id);
    const [m] = t.memos.splice(i, 1);
    changed();
    toast('메모를 삭제했어요', () => { t.memos.splice(i, 0, m); changed(); });
  },
  'memo-edit': (d) => memoForm(trip().memos.find((x) => x.id === d.id)),
  'manage-cats': catForm,
  'notepad-toggle': () => toggleNotepad(),
  'np-switch': (d) => switchPad(d.id),
  'np-add': () => addPad(),
  'np-edit': (d) => padForm(d.id),
  'it-add': (d) => addItin(d.date),
  'it-edit': (d) => itinForm(trip().itinerary.find((x) => x.id === d.id)),
  'it-del': (d) => {
    const t = trip();
    const i = t.itinerary.findIndex((x) => x.id === d.id);
    if (i < 0) return;
    const [x] = t.itinerary.splice(i, 1);
    closeModal();
    changed();
    toast('일정을 삭제했어요', () => { t.itinerary.splice(i, 0, x); changed(); });
  },
  'day-map': (d) => setMapDay(d.date),
  'map-day': (d) => setMapDay(d.date),
  'li-toggle': (d) => { const x = listItem(d.kind, d.id); x.done = !x.done; changed(); },
  'li-edit': (d) => listItemForm(d.kind, listItem(d.kind, d.id)),
  'li-del': (d) => {
    const t = trip();
    const i = t[d.kind].findIndex((x) => x.id === d.id);
    if (i < 0) return;
    const [x] = t[d.kind].splice(i, 1);
    closeModal();
    changed();
    toast(`'${x.text}' 삭제`, () => { t[d.kind].splice(i, 0, x); changed(); });
  },
  'li-hide': (d) => { ui.hideDone[d.kind] = !ui.hideDone[d.kind]; renderList(d.kind); },
  'li-reset': (d) => {
    if (!confirm('모든 항목의 체크를 해제할까요? (돌아올 때 짐 다시 쌀 때 유용해요)')) return;
    trip()[d.kind].forEach((x) => { x.done = false; });
    changed();
  },
  'li-group-add': (d) => groupForm(d.kind),
  'li-group-edit': (d) => groupForm(d.kind, +d.gi),
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const fn = actions[el.dataset.action];
  if (!fn) return;
  e.preventDefault();
  e.stopPropagation();
  fn(el.dataset, el, e);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing && e.target.matches?.('.it-title-in, .it-time-in')) { e.preventDefault(); addItin(e.target.dataset.date); return; }
  if (e.key === 'Enter' && !e.isComposing && e.target.matches?.('.li-add')) { e.preventDefault(); addListItem(e.target.dataset.kind, +e.target.dataset.gi); return; }
  if ((e.metaKey || e.ctrlKey) && e.key === '.' && ui.view === 'trip' && !$('#modal').open) { e.preventDefault(); toggleNotepad(); return; }
  if (e.key === 'Escape' && ui.pick && !$('#modal').open) { ui.pick = null; updateHint(); }
});

function route() {
  const m = location.hash.match(/^#\/trip\/([\w-]+)/);
  if (m && db.trips.some((t) => t.id === m[1])) openTrip(m[1]);
  else showShelf();
}
window.addEventListener('hashchange', () => { closeModal(); route(); });
window.addEventListener('pagehide', flushNotepad);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushNotepad(); });
// 다른 탭에서 데이터가 바뀌면 다시 불러오기
window.addEventListener('storage', (e) => {
  if (e.key !== STORE_KEY) return;
  // 이 창에서 아직 저장 안 된 메모장 글은 덮어쓰지 않도록 보관
  const ta = $('#np-text');
  const typing = ta && document.activeElement === ta;
  const padId = curPad()?.id;
  const pending = ta && padId && ta.value !== curPad().text ? ta.value : null;
  db = load();
  if (ui.view === 'trip' && db.trips.some((t) => t.id === ui.tripId)) {
    // 같은 여행이면 화면을 새로 만들지 않고 내용만 다시 그림 (지도·입력 유지)
    const t = trip();
    // 이 창에서 쓰는 중이면 그대로 두고(곧 이 창 내용이 저장됨), 아니면 다른 창 내용으로 맞춤
    const p = curPad(t);
    if (ta && p.id !== padId) ta.value = p.text || ''; // 보던 메모장이 다른 창에서 삭제됨
    else if (ta && pending == null && !typing && ta.value !== (p.text || '')) ta.value = p.text || '';
    renderNpPages();
    $('.trip')?.style.setProperty('--c', t.color);
    renderTripHead();
    renderFlights();
    refreshAll();
    return;
  }
  ui.view = '';
  route();
});
route();

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
