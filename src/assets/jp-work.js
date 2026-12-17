// 퇴직금 세금 · 시급 계산 엔진 (화면과 분리된 순수 함수 — test/ 에서 검사)
//
// 출처:
//  - 国税庁 No.1420「退職金を受け取ったとき（退職所得）」, No.2737「役員等の勤続年数が5年以下の者に対する退職手当等」 및 短期退職手当等 특례
//  - 労働基準法 37条: 법정 시간외 25%, 심야(22〜5시) 25% 할증 / 32条: 1일 8시간·주 40시간
import { baseIncomeTax } from './jp-tax.js';

const floor = (n, unit) => Math.floor(Math.max(0, n) / unit) * unit;

/** 退職所得控除: 1년 미만은 올림, 20년까지 40만/년(최저 80만), 이후 70만/년 */
export function retirementDeduction(years) {
  const y = Math.ceil(Math.max(0, years));
  if (y <= 0) return 0;
  return y <= 20 ? Math.max(800_000, 400_000 * y) : 8_000_000 + 700_000 * (y - 20);
}

/**
 * 퇴직금 세금 (회사에 「退職所得の受給に関する申告書」를 낸 경우)
 * @param {number} amount 퇴직금(엔)
 * @param {number} years  근속 연수 (4년 2개월이면 4.17 → 5년으로 계산)
 * @param {boolean} submitted 신고서 제출 여부. 안 내면 20.42% 일괄 원천징수
 */
export function retirementTax({ amount, years, submitted = true }) {
  amount = Math.max(0, amount || 0);
  const y = Math.ceil(Math.max(0, years || 0));
  const deduction = retirementDeduction(y);
  const over = Math.max(0, amount - deduction);
  // 근속 5년 이하(임원 제외): 공제 후 300만 엔을 넘는 부분은 1/2 을 적용하지 않음
  const shortTerm = y <= 5 && over > 3_000_000;
  const taxable = floor(shortTerm ? 1_500_000 + (over - 3_000_000) : over / 2, 1000);

  const settledTax = Math.floor((Math.round(baseIncomeTax(taxable)) * 1021) / 1000);
  const resident = floor((taxable * 6) / 100, 100) + floor((taxable * 4) / 100, 100);
  const withheld = submitted ? settledTax : Math.floor((amount * 2042) / 10000);
  return {
    years: y, deduction, taxable, shortTerm, resident,
    incomeTax: withheld,
    refund: Math.max(0, withheld - settledTax), // 확정신고로 돌려받을 수 있는 금액
    net: amount - withheld - resident,
  };
}

const toMin = (hhmm) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
};

/**
 * 시급 근무 계산. 끝나는 시각이 시작보다 이르면 다음 날로 본다.
 * 휴게는 심야가 아닌 시간에 쉰 것으로 보고, 모자라면 심야에서 뺀다.
 */
export function shiftPay({ wage, start, end, breakMin = 0, days = 1, transport = 0 }) {
  const s = toMin(start);
  let e = toMin(end);
  if (!Number.isFinite(s) || !Number.isFinite(e) || !(wage > 0)) return null;
  if (e <= s) e += 1440;

  let night = 0;
  for (let t = s; t < e; t++) { const h = Math.floor((t % 1440) / 60); if (h >= 22 || h < 5) night++; }
  const total = e - s;
  const rest = Math.min(Math.max(0, breakMin || 0), total);
  night -= Math.max(0, rest - (total - night));
  const work = total - rest;

  const dailyOver = Math.max(0, work - 480);
  const weeklyOver = Math.max(0, (work - dailyOver) * days - 2400);
  const overWeek = dailyOver * days + weeklyOver;
  const perMin = wage / 60;
  const base = perMin * work * days;
  const nightPay = perMin * 0.25 * night * days;
  const overPay = perMin * 0.25 * overWeek;
  const commute = Math.max(0, transport || 0) * days;
  const month = 52 / 12; // 한 달 평균 주 수
  const week = base + nightPay + overPay;
  return {
    work, night, weekMinutes: work * days, overWeek,
    needBreak: work > 480 ? 60 : work > 360 ? 45 : 0,
    month: { base: base * month, night: nightPay * month, over: overPay * month, commute: commute * month },
    weekPay: Math.round(week), monthPay: Math.round(week * month), yearPay: Math.round(week * 52),
    monthTotal: Math.round((week + commute) * month),
  };
}
