import { $, fmt, num, moneyInput, persist, getJpyKrw } from './common.js';

const form = $('#calc');
persist(form, 'travel-budget');
form.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);
let rate = 9; // 1엔당 원 (환율을 못 불러오면 임시값)
let live = false;
getJpyKrw().then((r) => {
  if (r) { rate = r.rate; live = true; }
  $('#fx-note').textContent = live ? `환율: 100엔 = ${fmt(rate * 100, 2)}원 (ECB 기준 ${r.date}). 실제 환전 환율과 다를 수 있습니다.` : `환율을 불러오지 못해 100엔 = ${rate * 100}원으로 임시 계산했습니다.`;
  render();
});

function render() {
  const f = form.elements;
  const p = Math.max(1, Number(f.people.value) || 1);
  const n = Math.max(0, Number(f.nights.value) || 0);
  const days = n + 1;
  const hotelJ = num(f.hotel) * Math.max(1, Number(f.rooms.value) || 1) * n + num(f.stayTax) * p * n;
  const dailyJ = (num(f.food) + num(f.trans) + num(f.sight)) * p * days;
  const shopJ = num(f.shop) * p;
  const flightK = num(f.flight) * p;
  const etcK = num(f.etcKrw) * p;
  const localJ = dailyJ + shopJ;
  const rows = [
    ['✈️ 항공권', flightK],
    ['🏨 숙박 (숙박세 포함)', hotelJ * rate],
    ['🍜 식비·교통·관광', dailyJ * rate],
    ['🛍️ 쇼핑', shopJ * rate],
    ['📦 기타', etcK],
  ];
  const total = rows.reduce((a, r) => a + r[1], 0);
  $('#r-total').textContent = `${fmt(Math.round(total / 10000))}만 원`;
  $('#r-total-s').textContent = `${fmt(total)}원`;
  $('#r-pp').textContent = `${fmt(Math.round(total / p / 10000))}만 원`;
  $('#r-days').textContent = `${n}박 ${days}일 · ${p}명`;
  $('#r-jpy').textContent = `${fmt(localJ)}엔`;
  $('#r-jpy-s').textContent = `1인 ${fmt(Math.round(localJ / p))}엔 (숙박 제외)`;
  $('#tbody').innerHTML = rows.map(([l, v]) => `<tr><td>${l}</td><td>${fmt(v)}원</td></tr>`).join('') + `<tr class="total"><td>합계</td><td>${fmt(total)}원</td></tr>`;
}
form.addEventListener('input', render);
render();
