import { $, fmt, num, moneyInput, getJpyKrw } from './common.js';

const KEY = 'calc:split';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const rowsEl = $('#rows');
let fx = null;
getJpyKrw().then((r) => { fx = r; render(); });

const members = () => [...new Set($('#members').value.split(/[,，、]/).map((s) => s.trim()).filter(Boolean))];

function rowHtml(d = {}) {
  const opts = members().map((m) => `<option${m === d.payer ? ' selected' : ''}>${esc(m)}</option>`).join('');
  return `<div class="row-item" data-row style="grid-template-columns:1fr 130px 110px 36px">
    <input type="text" data-k="desc" placeholder="내용 (예: 저녁)" value="${esc(d.desc ?? '')}">
    <span class="input-wrap"><input type="text" inputmode="numeric" data-k="amt" value="${esc(d.amt ?? '')}" placeholder="0"></span>
    <select data-k="payer">${opts}</select>
    <button type="button" data-del aria-label="삭제">✕</button>
  </div>`;
}

function save() {
  const rows = [...rowsEl.querySelectorAll('[data-row]')].map((r) => Object.fromEntries([...r.querySelectorAll('[data-k]')].map((i) => [i.dataset.k, i.value])));
  try { localStorage.setItem(KEY, JSON.stringify({ members: $('#members').value, cur: $('#cur').value, rows })); } catch {}
}
function load() {
  let d;
  try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
  if (d) { $('#members').value = d.members; $('#cur').value = d.cur; }
  const rows = d?.rows?.length ? d.rows : [
    { desc: '호텔', amt: '45,000', payer: '민수' }, { desc: '저녁 이자카야', amt: '18,600', payer: '지영' }, { desc: '교통카드 충전', amt: '6,000', payer: '서준' },
  ];
  rowsEl.innerHTML = rows.map(rowHtml).join('');
  rowsEl.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);
}
function refreshPayers() {
  const ms = members();
  rowsEl.querySelectorAll('select[data-k=payer]').forEach((s) => {
    const v = s.value;
    s.innerHTML = ms.map((m) => `<option${m === v ? ' selected' : ''}>${esc(m)}</option>`).join('');
  });
}

let lastText = '';
function render() {
  const ms = members();
  const cur = $('#cur').value;
  const unit = cur === 'JPY' ? '엔' : '원';
  const toKrw = (v) => (cur === 'JPY' && fx ? ` (약 ${fmt(Math.round(v * fx.rate))}원)` : '');
  const paid = Object.fromEntries(ms.map((m) => [m, 0]));
  let total = 0;
  rowsEl.querySelectorAll('[data-row]').forEach((r) => {
    const a = num(r.querySelector('[data-k=amt]'));
    const p = r.querySelector('[data-k=payer]').value;
    if (a && p in paid) { paid[p] += a; total += a; }
  });
  const share = ms.length ? total / ms.length : 0;
  const bal = ms.map((m) => [m, paid[m] - share]);

  // 최소 송금: 가장 많이 받을 사람 ↔ 가장 많이 낼 사람 짝짓기
  const cred = bal.filter((b) => b[1] > 0.5).map((b) => [...b]).sort((a, b) => b[1] - a[1]);
  const debt = bal.filter((b) => b[1] < -0.5).map((b) => [b[0], -b[1]]).sort((a, b) => b[1] - a[1]);
  const tr = [];
  let i = 0, j = 0;
  while (i < debt.length && j < cred.length) {
    const x = Math.min(debt[i][1], cred[j][1]);
    tr.push([debt[i][0], cred[j][0], Math.round(x)]);
    debt[i][1] -= x; cred[j][1] -= x;
    if (debt[i][1] < 0.5) i++;
    if (cred[j][1] < 0.5) j++;
  }

  $('#r-total').textContent = `${fmt(total)}${unit}`;
  $('#r-total-s').textContent = toKrw(total).replace(/[()]/g, '').trim();
  $('#r-pp').textContent = `${fmt(Math.round(share))}${unit}`;
  $('#r-pp-s').textContent = `${ms.length}명 기준${toKrw(share)}`;
  $('#transfers').innerHTML = tr.length
    ? tr.map(([a, b, x]) => `<div class="note" style="margin:6px 0;font-size:1rem;color:var(--text)"><strong>${esc(a)}</strong> → <strong>${esc(b)}</strong> : <strong style="color:var(--brand)">${fmt(x)}${unit}</strong><span class="muted">${toKrw(x)}</span></div>`).join('')
    : '<p class="muted">보낼 돈이 없어요.</p>';
  $('#tbody').innerHTML = bal.map(([m, b]) => `<tr><td>${esc(m)}</td><td>${fmt(paid[m])}${unit}</td><td style="color:${b >= 0 ? 'var(--good)' : '#e05d6f'}">${b >= 0 ? '+' : ''}${fmt(Math.round(b))}${unit}</td></tr>`).join('');
  lastText = `[여행 정산] 총 ${fmt(total)}${unit}, 1인 ${fmt(Math.round(share))}${unit}\n` + tr.map(([a, b, x]) => `${a} → ${b}: ${fmt(x)}${unit}`).join('\n');
}

$('#add').addEventListener('click', () => {
  rowsEl.insertAdjacentHTML('beforeend', rowHtml());
  rowsEl.lastElementChild.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);
  save(); render();
});
$('#reset').addEventListener('click', () => {
  rowsEl.innerHTML = rowHtml();
  rowsEl.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);
  save(); render();
});
rowsEl.addEventListener('click', (e) => {
  if (!e.target.matches('[data-del]')) return;
  e.target.closest('[data-row]').remove();
  save(); render();
});
$('#members').addEventListener('input', refreshPayers);
$('#calc').addEventListener('input', () => { save(); render(); });
$('#calc').addEventListener('change', () => { save(); render(); });
$('#copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(lastText); $('#copied').textContent = '복사했어요!'; } catch { $('#copied').textContent = '복사하지 못했어요'; }
});

load();
render();
