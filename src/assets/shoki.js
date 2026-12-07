import { $, fmt, yen, num, moneyInput, persist, getJpyKrw } from './common.js';

const form = $('#calc');
const d = new Date();
d.setMonth(d.getMonth() + 1, 1);
$('#moveIn').value = d.toISOString().slice(0, 10);
persist(form, 'shoki');
form.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);

let fx = null;
getJpyKrw().then((r) => { fx = r; render(); });

function render() {
  const f = form.elements;
  const rent = num(f.rent), kanri = num(f.kanri), monthly = rent + kanri;

  let prorate = 0, prorateLabel = '입주한 달 일할 월세';
  const mi = f.moveIn.value ? new Date(f.moveIn.value + 'T00:00:00') : null;
  if (mi && !isNaN(mi)) {
    const dim = new Date(mi.getFullYear(), mi.getMonth() + 1, 0).getDate();
    const days = dim - mi.getDate() + 1;
    prorate = Math.round((monthly * days) / dim);
    prorateLabel = `입주한 달 일할 월세 (${mi.getMonth() + 1}월, ${days}/${dim}일)`;
  }

  const rows = [
    ['敷金 (보증금)', rent * Number(f.shiki.value)],
    ['礼金 (사례금)', rent * Number(f.rei.value)],
    ['仲介手数料 (소비세 10% 포함)', Math.round(rent * Number(f.chukai.value) * 1.1)],
    ['보증회사 초기 보증료', Math.round(monthly * Number(f.hosho.value))],
    ['화재보험', num(f.kasai)],
    ['열쇠 교체비', num(f.kagi)],
    [prorateLabel, prorate],
    ...(f.nextMonth.checked ? [['다음 달 월세 (前家賃)', monthly]] : []),
    ['기타', num(f.etc)],
  ];
  const total = rows.reduce((a, [, v]) => a + v, 0);

  $('#r-total').textContent = yen(total);
  $('#r-krw').textContent = fx ? `약 ${fmt(Math.round((total * fx.rate) / 10000))}만 원` : '';
  $('#r-times').textContent = monthly ? `${fmt(total / monthly, 1)}배` : '-';
  $('#r-back').textContent = yen(rent * Number(f.shiki.value));
  $('#tbody').innerHTML =
    rows.filter(([, v]) => v > 0).map(([l, v]) => `<tr><td>${l}</td><td>${fmt(v)}엔</td></tr>`).join('') +
    `<tr class="total"><td>합계</td><td>${fmt(total)}엔</td></tr>`;
}
form.addEventListener('input', render);
form.addEventListener('change', render);
render();
