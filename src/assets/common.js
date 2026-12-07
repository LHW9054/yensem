// 공통 유틸: 숫자 입력, 포맷, 입력값 저장, 엔/원 환율
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const fmt = (n, d = 0) =>
  Number.isFinite(n) ? n.toLocaleString('ko-KR', { maximumFractionDigits: d, minimumFractionDigits: d }) : '-';
export const yen = (n) => `${fmt(n)}엔`;
export const won = (n) => `${fmt(n)}원`;

/** 쉼표가 들어간 입력값을 숫자로 */
export function num(el) {
  const v = Number(String(el?.value ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(v) ? v : 0;
}

/** 입력하면서 천 단위 쉼표 표시 */
export function moneyInput(el) {
  const format = () => {
    const digits = el.value.replace(/[^\d]/g, '');
    el.value = digits ? Number(digits).toLocaleString('ko-KR') : '';
  };
  el.addEventListener('input', format);
  format();
}

/** 폼 입력값을 브라우저에 저장했다가 다시 방문하면 복원 */
export function persist(form, key) {
  const k = `calc:${key}`;
  try {
    const saved = JSON.parse(localStorage.getItem(k) || '{}');
    for (const el of form.elements) {
      if (!el.name || !(el.name in saved)) continue;
      if (el.type === 'checkbox') el.checked = !!saved[el.name];
      else el.value = saved[el.name];
    }
  } catch {}
  form.addEventListener('input', () => {
    const data = {};
    for (const el of form.elements) if (el.name) data[el.name] = el.type === 'checkbox' ? el.checked : el.value;
    try { localStorage.setItem(k, JSON.stringify(data)); } catch {}
  });
}

/**
 * 1엔당 원화 기준환율 (유럽중앙은행 ECB 기준, frankfurter API).
 * 1시간 동안 브라우저에 캐시합니다. 실패하면 null.
 */
export async function getJpyKrw() {
  const KEY = 'fx:JPYKRW';
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (c && Date.now() - c.ts < 3600_000) return c;
  } catch {}
  const urls = [
    'https://api.frankfurter.dev/v1/latest?base=JPY&symbols=KRW',
    'https://api.frankfurter.app/latest?from=JPY&to=KRW',
  ];
  for (const u of urls) {
    try {
      const r = await fetch(u);
      if (!r.ok) continue;
      const j = await r.json();
      const rate = j?.rates?.KRW;
      if (rate) {
        const out = { rate, date: j.date, ts: Date.now() };
        try { localStorage.setItem(KEY, JSON.stringify(out)); } catch {}
        return out;
      }
    } catch {}
  }
  return null;
}
