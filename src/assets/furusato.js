import { $, fmt, yen, num, moneyInput, persist } from './common.js';
import { PREFECTURES, calcTakeHome, furusatoLimit } from './jp-tax.js';

const form = $('#calc');
$('#pref').innerHTML = PREFECTURES.map(([ja, ko, r]) => `<option value="${ja}"${ja === '東京都' ? ' selected' : ''}>${ja} (${ko}) ${r.toFixed(2)}%</option>`).join('');
persist(form, 'tedori'); // 실수령액 계산기와 입력값 공유
form.querySelectorAll('input[inputmode=numeric]').forEach(moneyInput);

function render() {
  const f = form.elements;
  const rate = PREFECTURES.find((p) => p[0] === f.pref.value)?.[2] ?? 9.85;
  const r = calcTakeHome({ monthly: num(f.monthly), bonus: num(f.bonus), bonusCount: Number(f.bonusCount.value), healthRate: rate, care40: f.care40.checked });
  $('#r-limit').textContent = yen(furusatoLimit(r));
  $('#r-gross').textContent = yen(r.gross);
  $('#r-rate').textContent = `소득세 한계세율 ${fmt(r.marginalRate * 100)}%`;
  $('#r-res').textContent = yen(r.residentIncomePart);
}
form.addEventListener('input', render);
form.addEventListener('change', render);
render();
