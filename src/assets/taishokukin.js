import { $, fmt, yen, num, moneyInput, persist } from './common.js';
import { retirementTax } from './jp-work.js';

const form = $('#calc');
persist(form, 'taishokukin');
moneyInput(form.elements.amount);

function render() {
  const f = form.elements;
  const amount = num(f.amount);
  const years = Math.max(0, num(f.years)) + Math.max(0, Math.min(11, num(f.months))) / 12;
  const r = retirementTax({ amount, years, submitted: f.submitted.checked });
  const tax = r.incomeTax + r.resident;

  $('#r-net').textContent = yen(r.net);
  $('#r-rate').textContent = amount ? `퇴직금의 ${fmt((r.net / amount) * 100, 1)}%` : '';
  $('#r-tax').textContent = yen(tax);
  $('#r-ded').textContent = yen(r.deduction);
  $('#r-years').textContent = `근속 ${r.years}년으로 계산`;
  $('#t-taxable').textContent = yen(r.taxable);
  $('#t-income').textContent = yen(r.incomeTax);
  $('#t-resident').textContent = yen(r.resident);

  $('#tip').textContent =
    !amount || !r.years ? '퇴직금과 근속 기간을 넣어 주세요.'
    : r.refund ? `신고서를 안 내면 20.42%가 먼저 떼입니다. 확정신고를 하면 약 ${yen(r.refund)}을 돌려받을 수 있습니다.`
    : r.shortTerm ? '근속 5년 이하라서 공제 후 300만 엔을 넘는 부분은 절반으로 줄여 주지 않습니다.'
    : tax === 0 ? '퇴직소득공제 안에 들어와서 세금이 없습니다.'
    : `공제 ${yen(r.deduction)}을 뺀 나머지의 절반에만 세금이 붙습니다.`;
}
form.addEventListener('input', render);
render();
