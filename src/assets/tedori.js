import { $, fmt, yen, num, moneyInput, persist, getJpyKrw } from './common.js';
import { PREFECTURES, calcTakeHome } from './jp-tax.js';

const form = $('#calc');
const pref = $('#pref');
pref.innerHTML = PREFECTURES.map(([ja, ko, r]) => `<option value="${ja}"${ja === '東京都' ? ' selected' : ''}>${ja} (${ko}) ${r.toFixed(2)}%</option>`).join('');
persist(form, 'tedori');
form.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);

let fx = null;
getJpyKrw().then((r) => { fx = r; render(); });
const krw = (n) => (fx ? `약 ${fmt(Math.round((n * fx.rate) / 10000))}만 원` : '');

const COLORS = { net: 'var(--brand)', si: '#f29f4c', itax: '#e05d6f', res: '#9b6bd6' };

function render() {
  const f = form.elements;
  const rate = PREFECTURES.find((p) => p[0] === f.pref.value)?.[2] ?? 9.85;
  const r = calcTakeHome({
    monthly: num(f.monthly), bonus: num(f.bonus), bonusCount: Number(f.bonusCount.value),
    healthRate: rate, care40: f.care40.checked, firstYear: f.firstYear.checked,
  });

  $('#r-net').textContent = yen(r.net);
  $('#r-net-krw').textContent = krw(r.net);
  $('#r-month').textContent = yen(Math.round(r.net / 12));
  $('#r-month-krw').textContent = krw(r.net / 12);
  $('#r-pct').textContent = r.gross ? `${fmt((r.net / r.gross) * 100, 1)}%` : '-';
  $('#r-gross').textContent = `額面 연 ${yen(r.gross)}`;

  const parts = [['net', '실수령', r.net], ['si', '사회보험', r.siTotal], ['itax', '소득세', r.incomeTax], ['res', '주민세', r.resident]];
  $('#bar').innerHTML = r.gross ? parts.map(([k, , v]) => `<span style="width:${(v / r.gross) * 100}%;background:${COLORS[k]}"></span>`).join('') : '';
  $('#legend').innerHTML = parts.map(([k, l, v]) => `<span><i style="background:${COLORS[k]}"></i>${l} ${r.gross ? fmt((v / r.gross) * 100, 1) : 0}%</span>`).join('');

  const rows = [
    ['건강보험료 (健康保険)', r.monthlySI.health, r.annualSI.health],
    ...(f.care40.checked ? [['개호보험료 (介護保険)', r.monthlySI.care, r.annualSI.care]] : []),
    ['子ども・子育て支援金', r.monthlySI.child, r.annualSI.child],
    ['후생연금 (厚生年金)', r.monthlySI.pension, r.annualSI.pension],
    ['고용보험 (雇用保険)', r.monthlySI.employment, r.annualSI.employment],
    ['소득세 (所得税・復興税)', Math.round(r.incomeTax / 12), r.incomeTax],
    ['주민세 (住民税)', Math.round(r.resident / 12), r.resident],
  ];
  const monthlyDed = rows.reduce((a, x) => a + x[1], 0);
  const annualDed = rows.reduce((a, x) => a + x[2], 0);
  $('#tbody').innerHTML =
    rows.map(([l, m, y]) => `<tr><td>${l}</td><td>${fmt(m)}</td><td>${fmt(y)}</td></tr>`).join('') +
    `<tr class="total"><td>공제 합계</td><td>${fmt(monthlyDed)}</td><td>${fmt(annualDed)}</td></tr>` +
    `<tr><td>標準報酬月額 (건강 / 연금)</td><td colspan="2">${fmt(r.healthStd)} / ${fmt(r.pensionStd)}</td></tr>`;
}

form.addEventListener('input', render);
form.addEventListener('change', render);
render();
