import { $, fmt, yen, num, moneyInput, persist, getJpyKrw } from './common.js';

const form = $('#calc');
persist(form, 'tax');
form.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);
let fx = null;
getJpyKrw().then((r) => { fx = r; render(); });
const krw = (n) => (fx ? `약 ${fmt(Math.round(n * fx.rate))}원` : '');

function render() {
  const f = form.elements;
  const a = num(f.amount), pct = Number(f.rate.value);
  // 일본 소비세는 보통 1엔 미만 버림
  // 정수 연산으로 부동소수점 오차 방지 (예: 1100 / 1.1 = 1000.0000000000001)
  const ex = f.mode.value === 'ex' ? a : Math.round((a * 100) / (100 + pct));
  const inc = f.mode.value === 'ex' ? Math.floor((a * (100 + pct)) / 100) : a;
  $('#r-in').textContent = yen(inc); $('#r-in-krw').textContent = krw(inc);
  $('#r-ex').textContent = yen(ex); $('#r-ex-krw').textContent = krw(ex);
  $('#r-tax').textContent = yen(inc - ex); $('#r-tax-krw').textContent = krw(inc - ex);
}
form.addEventListener('input', render);
form.addEventListener('change', render);
render();
