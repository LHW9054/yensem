// 계산이 맞는지 검사: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { calcTakeHome, furusatoLimit, incomeTax } from '../src/assets/jp-tax.js';
import { retirementDeduction, retirementTax, shiftPay } from '../src/assets/jp-work.js';

test('실수령액: 합계가 맞고, 첫해는 주민세가 없다', () => {
  const r = calcTakeHome({ monthly: 300_000 });
  assert.equal(r.gross, 3_600_000);
  assert.equal(r.net, r.gross - r.siTotal - r.incomeTax - r.resident);
  assert.equal(calcTakeHome({ monthly: 300_000, firstYear: true }).resident, 0);
  assert.ok(calcTakeHome({ monthly: 300_000, care40: true }).siTotal > r.siTotal);
});
test('소득세: 구간이 바뀌는 곳에서 튀지 않는다', () => {
  for (const edge of [1_950_000, 3_300_000, 6_950_000, 9_000_000, 18_000_000, 40_000_000])
    assert.ok(Math.abs(incomeTax(edge) - incomeTax(edge - 1000)) <= 600, String(edge));
});
test('후루사토 한도: 소득이 없으면 0, 늘면 커진다', () => {
  assert.equal(furusatoLimit(calcTakeHome({ monthly: 0 })), 0);
  assert.ok(furusatoLimit(calcTakeHome({ monthly: 500_000 })) > furusatoLimit(calcTakeHome({ monthly: 300_000 })));
});
test('퇴직소득공제: 최저 80만, 20년까지 40만, 그 뒤 70만', () => {
  assert.deepEqual([0, 1, 5, 20, 21, 25].map(retirementDeduction), [0, 800_000, 2_000_000, 8_000_000, 8_700_000, 11_500_000]);
  assert.equal(retirementDeduction(4 + 2 / 12), 2_000_000);
});
test('퇴직금: 가이드 글의 예시와 같다', () => {
  const a = retirementTax({ amount: 3_000_000, years: 5 });
  assert.deepEqual([a.taxable, a.incomeTax, a.resident], [500_000, 25_525, 50_000]);
  const b = retirementTax({ amount: 20_000_000, years: 25 });
  assert.deepEqual([b.taxable, b.incomeTax, b.resident], [4_250_000, 431_372, 425_000]);
});
test('퇴직금: 5년 이하 특례 · 신고서를 안 낸 경우 · 공제 안', () => {
  const s = retirementTax({ amount: 8_000_000, years: 5 });
  assert.equal(s.shortTerm, true);
  assert.equal(s.taxable, 1_500_000 + 3_000_000);
  const n = retirementTax({ amount: 3_000_000, years: 5, submitted: false });
  assert.deepEqual([n.incomeTax, n.refund], [612_600, 612_600 - 25_525]);
  assert.equal(retirementTax({ amount: 1_000_000, years: 3 }).net, 1_000_000);
});
test('시급: 심야 · 연장 · 자정 넘기', () => {
  const a = shiftPay({ wage: 1200, start: '17:00', end: '23:00', days: 1 });
  assert.deepEqual([a.work, a.night, a.weekPay], [360, 60, 7_500]);
  const b = shiftPay({ wage: 1000, start: '09:00', end: '19:00', breakMin: 60, days: 1 });
  assert.deepEqual([b.work, b.overWeek, b.weekPay], [540, 60, 9_250]);
  const c = shiftPay({ wage: 1000, start: '22:00', end: '05:00', days: 1 });
  assert.deepEqual([c.work, c.night, c.weekPay], [420, 420, 8_750]);
  const d = shiftPay({ wage: 1000, start: '09:00', end: '17:00', days: 6 });
  assert.equal(d.overWeek, 480); // 주 48시간 → 8시간이 연장
  assert.equal(shiftPay({ wage: 0, start: '09:00', end: '17:00' }), null);
});
test('메뉴에 있는 계산기는 모두 페이지가 있고 첫 화면에도 있다', () => {
  const { tools } = JSON.parse(fs.readFileSync(new URL('../site.config.json', import.meta.url), 'utf8'));
  const home = fs.readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
  for (const { href } of tools) {
    assert.ok(fs.existsSync(new URL(`../src${href.slice(0, -1)}.html`, import.meta.url)), href);
    assert.ok(home.includes(`href="${href}"`), `첫 화면: ${href}`);
  }
});
