import { $, fmt, num, moneyInput, persist, getJpyKrw } from './common.js';

const form = $('#calc');
persist(form, 'exchange');
form.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);
const rateEl = $('#rate');

getJpyKrw().then((r) => {
  if (r) {
    if (!rateEl.value || !rateEl.dataset.touched) rateEl.value = (r.rate * 100).toFixed(2);
    $('#rate-src').textContent = `ECB 기준환율 ${r.date} (직접 수정 가능)`;
  } else {
    $('#rate-src').textContent = '환율을 불러오지 못했습니다. 직접 입력하세요.';
  }
  render();
});
rateEl.addEventListener('input', () => (rateEl.dataset.touched = '1'));

function render() {
  const f = form.elements;
  const jk = f.dir.value === 'jk';
  $('#amt-unit').textContent = $('#fee-unit').textContent = jk ? '엔' : '원';
  const per1 = Number(rateEl.value) / 100; // 1엔당 원
  const amount = num(f.amount), fee = num(f.fee), spread = Number(f.spread.value) / 100 || 0;
  if (!per1) { $('#r-net').textContent = '-'; return; }

  const convert = (v) => (jk ? v * per1 : v / per1);
  const base = convert(amount);
  const eff = convert(Math.max(0, amount - fee)) * (1 - spread);
  const unitTo = jk ? '원' : '엔';
  $('#r-net').textContent = `${fmt(eff)}${unitTo}`;
  $('#r-base').textContent = `${fmt(base)}${unitTo}`;
  $('#r-cost').textContent = `${fmt(base - eff)}${unitTo}`;
  $('#r-cost-pct').textContent = base ? `보내는 금액의 ${fmt(((base - eff) / base) * 100, 2)}%` : '';
  const effRate = jk ? (amount ? (eff / amount) * 100 : 0) : eff ? (amount / eff) * 100 : 0;
  $('#r-eff').textContent = effRate ? `실질 환율 100엔 = ${fmt(effRate, 2)}원` : '';

  $('#quick').innerHTML = [1000, 5000, 10000, 30000, 50000, 100000, 300000, 1000000]
    .map((y) => `<tr><td>${fmt(y)}엔</td><td>${fmt(y * per1)}원</td></tr>`).join('');
}
form.addEventListener('input', render);
form.addEventListener('change', render);
render();
