import { $, fmt, num, moneyInput, persist, getJpyKrw } from './common.js';

const form = $('#calc');
persist(form, 'travel-exchange');
form.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);
const rateEl = $('#rate');

getJpyKrw().then((r) => {
  if (r) {
    rateEl.value = (r.rate * 100).toFixed(2);
    $('#rate-src').textContent = `ECB 기준환율 ${r.date} (직접 수정 가능)`;
  } else $('#rate-src').textContent = '환율을 불러오지 못했습니다. 직접 입력하세요.';
  render();
});

function render() {
  const f = form.elements;
  const per1 = Number(rateEl.value) / 100;
  const amount = num(f.amount);
  if (!per1 || !amount) { $('#tbody').innerHTML = '<tr><td colspan="3" class="muted">금액과 환율을 입력하세요</td></tr>'; return; }
  const base = amount * per1;
  const cashFee = (Number(f.spread.value) / 100) * (1 - Number(f.pref.value) / 100);
  const options = [
    ['💵 현금 환전', base * (1 + cashFee)],
    ['💳 트래블카드', base * (1 + Number(f.travel.value) / 100) + num(f.atm)],
    ['🏦 일반 카드', base * (1 + Number(f.card.value) / 100)],
  ];
  const min = Math.min(...options.map((o) => o[1]));
  $('#tbody').innerHTML =
    `<tr><td class="muted">기준환율 그대로</td><td>${fmt(base)}원</td><td>-</td></tr>` +
    options.map(([l, v]) => `<tr${v === min ? ' style="font-weight:800;color:var(--brand)"' : ''}><td>${l}${v === min ? ' 👍' : ''}</td><td>${fmt(v)}원</td><td>${fmt(v - base)}원</td></tr>`).join('');
  const best = options.find((o) => o[1] === min);
  const worst = Math.max(...options.map((o) => o[1]));
  $('#best').textContent = `${best[0].slice(2).trim()}이(가) 가장 저렴하고, 가장 비싼 방법보다 ${fmt(worst - min)}원 아낄 수 있어요.`;
}
form.addEventListener('input', render);
render();
