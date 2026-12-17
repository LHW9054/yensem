import { $, fmt, yen, num, moneyInput, persist } from './common.js';
import { shiftPay } from './jp-work.js';

const form = $('#calc');
persist(form, 'jikyu');
[form.elements.wage, form.elements.transport].forEach(moneyInput);

const hm = (min) => `${Math.floor(min / 60)}시간${min % 60 ? ` ${Math.round(min % 60)}분` : ''}`;
const COLORS = ['#2f5bd3', '#9b6bd6', '#f29f4c', '#4fb0c6'];

function render() {
  const f = form.elements;
  const breakMin = num(f.breakMin);
  const r = shiftPay({ wage: num(f.wage), start: f.start.value, end: f.end.value, breakMin, days: Number(f.days.value), transport: num(f.transport) });
  if (!r) { $('#r-month').textContent = '-'; $('#tip').textContent = '시급과 근무 시간을 넣어 주세요.'; return; }

  $('#r-month').textContent = yen(r.monthTotal);
  $('#r-month-sub').textContent = r.month.commute ? `교통비 ${fmt(Math.round(r.month.commute))}엔 포함` : '교통비 별도';
  $('#r-week').textContent = hm(r.weekMinutes);
  $('#r-day').textContent = `하루 ${hm(r.work)}${r.night ? ` · 심야 ${hm(r.night)}` : ''}`;
  $('#r-year').textContent = yen(r.yearPay);

  const parts = [['기본', r.month.base], ['심야 할증', r.month.night], ['연장 할증', r.month.over], ['교통비', r.month.commute]].map(([l, v], i) => [l, Math.round(v), COLORS[i]]).filter((p) => p[1] > 0);
  const sum = parts.reduce((a, p) => a + p[1], 0);
  $('#bar').innerHTML = parts.map(([, v, c]) => `<span style="width:${(v / sum) * 100}%;background:${c}"></span>`).join('');
  $('#legend').innerHTML = parts.map(([l, v, c]) => `<span><i style="background:${c}"></i>${l} ${fmt(v)}엔</span>`).join('');

  const notes = [];
  if (breakMin < r.needBreak) notes.push(`이 근무 시간이면 법으로 ${r.needBreak}분 이상 쉬어야 합니다.`);
  if (r.weekMinutes > 28 * 60) notes.push('유학생(자격외활동 허가)은 주 28시간까지만 일할 수 있습니다.');
  if (r.weekMinutes >= 20 * 60) notes.push('주 20시간 이상이면 고용보험료가 빠집니다(낮에 학교에 다니는 학생은 제외).');
  $('#tip').textContent = notes.join(' ') || '세금·보험료를 빼기 전 금액입니다.';
}
form.addEventListener('input', render);
render();
