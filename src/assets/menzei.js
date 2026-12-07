import { $, fmt, yen, num, moneyInput, getJpyKrw } from './common.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MIN = 5000; // 같은 매장, 하루, 세금 제외 기준
const KEY = 'calc:menzei';
const rowsEl = $('#rows');
let fx = null;
getJpyKrw().then((r) => { fx = r; render(); });

function rowHtml(i, d = {}) {
  return `<div class="panel" style="margin:0;padding:14px" data-row>
    <div class="form-grid">
      <label class="field">매장 이름<input type="text" data-k="name" value="${esc(d.name ?? `매장 ${i + 1}`)}"></label>
      <label class="field">일반 물품 (10%) 세금 포함
        <span class="input-wrap"><input type="text" inputmode="numeric" data-k="g" value="${esc(d.g ?? '')}" placeholder="0"><span class="unit">엔</span></span>
        <small>옷·전자제품·화장품 등</small></label>
      <label class="field">식품·음료 (8%) 세금 포함
        <span class="input-wrap"><input type="text" inputmode="numeric" data-k="f" value="${esc(d.f ?? '')}" placeholder="0"><span class="unit">엔</span></span>
        <small>과자·차·건강식품 등 (주류 제외)</small></label>
    </div>
    <div style="text-align:right;margin-top:8px"><button type="button" class="ghost" data-del>삭제</button></div>
  </div>`;
}

function load() {
  let data;
  try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
  if (!data?.rows?.length) data = { rows: [{ name: '드럭스토어', g: '3,300', f: '4,320' }, { name: '전자제품 매장', g: '22,000', f: '' }] };
  rowsEl.innerHTML = data.rows.map((d, i) => rowHtml(i, d)).join('');
  if (data.fee != null) $('#calc').elements.fee.value = data.fee;
  rowsEl.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);
}
function save() {
  const rows = [...rowsEl.querySelectorAll('[data-row]')].map((r) => Object.fromEntries([...r.querySelectorAll('[data-k]')].map((i) => [i.dataset.k, i.value])));
  try { localStorage.setItem(KEY, JSON.stringify({ rows, fee: $('#calc').elements.fee.value })); } catch {}
}

function render() {
  const fee = (Number($('#calc').elements.fee.value) || 0) / 100;
  let refund = 0, eligible = 0, ok = 0, short = 0, shortNeed = [];
  const out = [];
  rowsEl.querySelectorAll('[data-row]').forEach((r) => {
    const g = num(r.querySelector('[data-k=g]')), f = num(r.querySelector('[data-k=f]'));
    const name = esc(r.querySelector('[data-k=name]').value || '매장');
    if (!g && !f) return;
    const gEx = Math.round((g * 100) / 110), fEx = Math.round((f * 100) / 108); // 정수 연산으로 부동소수점 오차 방지
    const ex = gEx + fEx;
    const tax = g - gEx + (f - fEx);
    if (ex >= MIN) {
      const rf = Math.floor(tax * (1 - fee));
      refund += rf; eligible += g + f; ok++;
      out.push(`<tr><td>✅ ${name}</td><td>${fmt(ex)}엔</td><td>${fmt(rf)}엔</td></tr>`);
    } else {
      short++; shortNeed.push(`${name} ${fmt(MIN - ex)}엔`);
      out.push(`<tr><td>⚠️ ${name} <small class="muted">(세금 제외 ${fmt(MIN - ex)}엔 부족)</small></td><td>${fmt(ex)}엔</td><td>0엔</td></tr>`);
    }
  });
  $('#r-refund').textContent = yen(refund);
  $('#r-refund-krw').textContent = fx ? `약 ${fmt(Math.round(refund * fx.rate))}원` : '';
  $('#r-eligible').textContent = yen(eligible);
  $('#r-count').textContent = `${ok}개 매장 조건 충족`;
  $('#r-short').textContent = `${short}곳`;
  $('#r-short-s').textContent = short ? `더 사면 면세: ${shortNeed.join(', ')}` : '모든 매장이 조건을 채웠어요';
  $('#tbody').innerHTML = out.join('') || '<tr><td colspan="3" class="muted">금액을 입력하세요</td></tr>';
}

$('#add').addEventListener('click', () => {
  const n = rowsEl.querySelectorAll('[data-row]').length;
  rowsEl.insertAdjacentHTML('beforeend', rowHtml(n));
  rowsEl.lastElementChild.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);
  save(); render();
});
$('#reset').addEventListener('click', () => {
  rowsEl.innerHTML = rowHtml(0);
  rowsEl.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);
  save(); render();
});
rowsEl.addEventListener('click', (e) => {
  if (!e.target.matches('[data-del]')) return;
  e.target.closest('[data-row]').remove();
  save(); render();
});
$('#calc').addEventListener('input', () => { save(); render(); });

load();
render();
