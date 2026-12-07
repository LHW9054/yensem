import { $, fmt, num, moneyInput } from './common.js';

const KEY = 'calc:pass';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const rowsEl = $('#rows');

const rowHtml = (d = {}) => `<div class="row-item" data-row>
  <input type="text" data-k="name" placeholder="구간 (예: 도쿄 → 교토)" value="${esc(d.name ?? '')}">
  <span class="input-wrap"><input type="text" inputmode="numeric" data-k="fare" placeholder="0" value="${esc(d.fare ?? '')}"><span class="unit">엔</span></span>
  <button type="button" data-del aria-label="삭제">✕</button>
</div>`;

function save() {
  const rows = [...rowsEl.querySelectorAll('[data-row]')].map((r) => Object.fromEntries([...r.querySelectorAll('[data-k]')].map((i) => [i.dataset.k, i.value])));
  try { localStorage.setItem(KEY, JSON.stringify({ name: $('#passName').value, price: $('#passPrice').value, rows })); } catch {}
}
function load() {
  let d;
  try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
  if (d) { $('#passName').value = d.name; $('#passPrice').value = d.price; }
  const rows = d?.rows?.length ? d.rows : [{ name: '' }, { name: '' }, { name: '' }];
  rowsEl.innerHTML = rows.map(rowHtml).join('');
  document.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);
}

function render() {
  const price = num($('#passPrice'));
  const fares = [...rowsEl.querySelectorAll('[data-k=fare]')].map(num).filter((v) => v > 0);
  const sum = fares.reduce((a, b) => a + b, 0);
  const name = $('#passName').value || '패스';
  $('#r-sum').textContent = `${fmt(sum)}엔`;
  $('#r-cnt').textContent = `${fares.length}개 구간`;
  $('#r-pass').textContent = `${fmt(price)}엔`;
  $('#r-pass-s').textContent = esc(name);
  if (!price || !sum) {
    $('#r-verdict').textContent = '-';
    $('#r-verdict-s').textContent = '패스 가격과 구간 요금을 입력하세요';
    $('#bar').innerHTML = ''; $('#bar-s').textContent = '';
    return;
  }
  const diff = sum - price;
  $('#r-verdict').textContent = diff > 0 ? '패스 이득 👍' : diff === 0 ? '본전' : '개별 구매 이득';
  $('#r-verdict-s').textContent = diff > 0 ? `${fmt(diff)}엔 절약` : diff < 0 ? `패스를 사면 ${fmt(-diff)}엔 손해` : '';
  const pct = Math.min(100, (sum / price) * 100);
  $('#bar').innerHTML = `<span style="width:${pct}%;background:${diff >= 0 ? 'var(--good)' : 'var(--brand)'}"></span>`;
  $('#bar-s').textContent = `패스 가격의 ${fmt((sum / price) * 100)}%를 타는 일정입니다.${diff < 0 ? ` 본전까지 ${fmt(-diff)}엔 남았어요.` : ''}`;
}

$('#add').addEventListener('click', () => {
  rowsEl.insertAdjacentHTML('beforeend', rowHtml());
  rowsEl.lastElementChild.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);
  save(); render();
});
$('#reset').addEventListener('click', () => {
  rowsEl.innerHTML = rowHtml() + rowHtml() + rowHtml();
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
