import { $, fmt, yen, num, moneyInput, persist, getJpyKrw } from './common.js';

const form = $('#calc');
persist(form, 'budget');
form.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);

let fx = null;
getJpyKrw().then((r) => { fx = r; render(); });
const krw = (n) => (fx ? `약 ${fmt(Math.round((n * fx.rate) / 10000))}만 원` : '');

const GROUPS = [
  ['주거', ['rent'], '#2f5bd3'],
  ['공과금·통신', ['util', 'tel', 'sub', 'ins'], '#4fb0c6'],
  ['식비', ['food'], '#f29f4c'],
  ['생활·교통', ['daily', 'trans', 'cloth'], '#9b6bd6'],
  ['여가·기타', ['fun', 'korea', 'etc'], '#e05d6f'],
];

function render() {
  const f = form.elements;
  const income = num(f.income);
  const groups = GROUPS.map(([l, keys, c]) => [l, keys.reduce((a, k) => a + num(f[k]), 0), c]);
  const total = groups.reduce((a, g) => a + g[1], 0);
  const save = income - total;

  $('#r-total').textContent = yen(total);
  $('#r-total-krw').textContent = krw(total);
  $('#r-save').textContent = yen(save);
  $('#r-save').style.color = save < 0 ? '#e05d6f' : '';
  $('#r-rate').textContent = income ? `실수령액의 ${fmt((save / income) * 100, 1)}%` : '';
  $('#r-year').textContent = yen(save * 12);
  $('#r-year-krw').textContent = krw(save * 12);

  $('#bar').innerHTML = total ? groups.map(([, v, c]) => `<span style="width:${(v / total) * 100}%;background:${c}"></span>`).join('') : '';
  $('#legend').innerHTML = groups.map(([l, v, c]) => `<span><i style="background:${c}"></i>${l} ${fmt(v)}엔</span>`).join('');

  const rentShare = income ? num(f.rent) / income : 0;
  $('#tip').textContent =
    save < 0 ? '지출이 실수령액보다 많습니다. 변동비부터 줄여 보세요.'
    : rentShare > 0.35 ? `월세가 실수령액의 ${fmt(rentShare * 100)}%입니다. 3분의 1을 넘으면 저축이 빠듯해지기 쉽습니다.`
    : `월세 비중 ${fmt(rentShare * 100)}%로 무난한 편입니다.`;
}
form.addEventListener('input', render);
render();
