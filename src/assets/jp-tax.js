// 일본 급여 실수령액(手取り) 계산 엔진 — 2026년(令和8年) 기준
//
// 출처(2026-11 확인):
//  - 協会けんぽ 令和8年度 都道府県単位保険料率 (3月分〜), 介護保険料率 1.62%, 子ども・子育て支援金率 0.23% (4月分〜)
//  - 厚生労働省 令和8年度 雇用保険料率: 一般の事業 労働者負担 5/1000
//  - 国税庁「令和8年4月 源泉所得税の改正のあらまし」: 基礎控除 104万/67万/62万, 給与所得控除 最低保障額 74万(収入220万以下)
//  - 厚生年金 18.3% (労使折半), 標準報酬月額 8.8万〜65万
//  - 住民税: 所得割10%, 基礎控除43万, 均等割5,000円(森林環境税 포함), 調整控除 2,500円(단신 가정)
//
// 단순화한 부분: 부양가족·배우자 공제, 생명보험료 공제, 소득금액조정공제, 1엔 단위 끝수 처리는 반영하지 않습니다.

export const YEAR = 2026;

export const PREFECTURES = [
  ['北海道', '홋카이도', 10.28], ['青森県', '아오모리', 9.85], ['岩手県', '이와테', 9.51], ['宮城県', '미야기', 10.10],
  ['秋田県', '아키타', 10.01], ['山形県', '야마가타', 9.75], ['福島県', '후쿠시마', 9.50], ['茨城県', '이바라키', 9.52],
  ['栃木県', '도치기', 9.82], ['群馬県', '군마', 9.68], ['埼玉県', '사이타마', 9.67], ['千葉県', '지바', 9.73],
  ['東京都', '도쿄', 9.85], ['神奈川県', '가나가와', 9.92], ['新潟県', '니가타', 9.21], ['富山県', '도야마', 9.59],
  ['石川県', '이시카와', 9.70], ['福井県', '후쿠이', 9.71], ['山梨県', '야마나시', 9.55], ['長野県', '나가노', 9.63],
  ['岐阜県', '기후', 9.80], ['静岡県', '시즈오카', 9.61], ['愛知県', '아이치', 9.93], ['三重県', '미에', 9.77],
  ['滋賀県', '시가', 9.88], ['京都府', '교토', 9.89], ['大阪府', '오사카', 10.13], ['兵庫県', '효고', 10.12],
  ['奈良県', '나라', 9.91], ['和歌山県', '와카야마', 10.06], ['鳥取県', '돗토리', 9.86], ['島根県', '시마네', 9.94],
  ['岡山県', '오카야마', 10.05], ['広島県', '히로시마', 9.78], ['山口県', '야마구치', 10.15], ['徳島県', '도쿠시마', 10.24],
  ['香川県', '가가와', 10.02], ['愛媛県', '에히메', 9.98], ['高知県', '고치', 10.05], ['福岡県', '후쿠오카', 10.11],
  ['佐賀県', '사가', 10.55], ['長崎県', '나가사키', 10.06], ['熊本県', '구마모토', 10.08], ['大分県', '오이타', 10.08],
  ['宮崎県', '미야자키', 9.77], ['鹿児島県', '가고시마', 10.13], ['沖縄県', '오키나와', 9.44],
];

export const RATES = {
  care: 1.62, // 介護保険 (40〜64세), 합계 %
  child: 0.23, // 子ども・子育て支援金, 합계 %
  pension: 18.3, // 厚生年金, 합계 %
  employment: 0.5, // 雇用保険 근로자 부담 %
};

// 健康保険 標準報酬月額 등급표: [표준보수월액, 이 금액 미만까지]
const GRADES = [
  [58000, 63000], [68000, 73000], [78000, 83000], [88000, 93000], [98000, 101000], [104000, 107000],
  [110000, 114000], [118000, 122000], [126000, 130000], [134000, 138000], [142000, 146000], [150000, 155000],
  [160000, 165000], [170000, 175000], [180000, 185000], [190000, 195000], [200000, 210000], [220000, 230000],
  [240000, 250000], [260000, 270000], [280000, 290000], [300000, 310000], [320000, 330000], [340000, 350000],
  [360000, 370000], [380000, 395000], [410000, 425000], [440000, 455000], [470000, 485000], [500000, 515000],
  [530000, 545000], [560000, 575000], [590000, 605000], [620000, 635000], [650000, 665000], [680000, 695000],
  [710000, 730000], [750000, 770000], [790000, 810000], [830000, 855000], [880000, 905000], [930000, 955000],
  [980000, 1005000], [1030000, 1055000], [1090000, 1115000], [1150000, 1175000], [1210000, 1235000],
  [1270000, 1295000], [1330000, 1355000], [1390000, Infinity],
];

export function healthStandard(monthly) {
  for (const [std, under] of GRADES) if (monthly < under) return std;
  return 1390000;
}
export function pensionStandard(monthly) {
  return Math.min(650000, Math.max(88000, healthStandard(monthly)));
}

/** 소득세용 給与所得控除 (令和8・9年分) */
export function salaryDeduction(income) {
  if (income <= 2_200_000) return Math.min(income, 740_000);
  if (income <= 3_600_000) return income * 0.3 + 80_000;
  if (income <= 6_600_000) return income * 0.2 + 440_000;
  if (income <= 8_500_000) return income * 0.1 + 1_100_000;
  return 1_950_000;
}
/** 주민세용 給与所得控除 (최저 65만) */
export function residentSalaryDeduction(income) {
  if (income <= 1_900_000) return Math.min(income, 650_000);
  if (income <= 3_600_000) return income * 0.3 + 80_000;
  return salaryDeduction(income);
}

/** 소득세 基礎控除 (令和8年分) — 합계소득금액 기준 */
export function basicDeduction(total) {
  if (total <= 4_890_000) return 1_040_000;
  if (total <= 6_550_000) return 670_000;
  if (total <= 23_500_000) return 620_000;
  if (total <= 24_000_000) return 480_000;
  if (total <= 24_500_000) return 320_000;
  if (total <= 25_000_000) return 160_000;
  return 0;
}
/** 주민세 基礎控除 */
export function residentBasicDeduction(total) {
  if (total <= 24_000_000) return 430_000;
  if (total <= 24_500_000) return 290_000;
  if (total <= 25_000_000) return 150_000;
  return 0;
}

const BRACKETS = [
  [1_950_000, 0.05, 0], [3_300_000, 0.10, 97_500], [6_950_000, 0.20, 427_500], [9_000_000, 0.23, 636_000],
  [18_000_000, 0.33, 1_536_000], [40_000_000, 0.40, 2_796_000], [Infinity, 0.45, 4_796_000],
];
export function incomeTaxRate(taxable) {
  for (const [under, rate] of BRACKETS) if (taxable < under) return rate;
  return 0.45;
}
/** 과세소득 → 소득세 + 부흥특별소득세(2.1%), 100엔 미만 버림 */
export function incomeTax(taxable) {
  if (taxable <= 0) return 0;
  for (const [under, rate, ded] of BRACKETS) {
    if (taxable < under) return Math.floor(((taxable * rate - ded) * 1.021) / 100) * 100;
  }
  return 0;
}

/** 과세소득 → 소득세 본세만 (부흥세·끝수 처리 전) */
export function baseIncomeTax(taxable) {
  if (taxable <= 0) return 0;
  const [, rate, ded] = BRACKETS.find(([under]) => taxable < under);
  return taxable * rate - ded;
}

const floor1000 = (n) => Math.floor(Math.max(0, n) / 1000) * 1000;

/**
 * @param {object} p
 * @param {number} p.monthly  월급(額面, 엔)
 * @param {number} p.bonus    연간 상여 합계(엔)
 * @param {number} p.bonusCount 상여 횟수
 * @param {number} p.healthRate 건강보험료율 합계(%)
 * @param {boolean} p.care40  40〜64세 여부(개호보험)
 * @param {boolean} p.firstYear 일본 온 첫해(주민세 없음)
 */
export function calcTakeHome({ monthly, bonus = 0, bonusCount = 0, healthRate = 9.85, care40 = false, firstYear = false }) {
  monthly = Math.max(0, monthly || 0);
  bonus = Math.max(0, bonus || 0);
  bonusCount = bonus > 0 ? Math.max(1, bonusCount || 1) : 0;

  const hs = healthStandard(monthly);
  const ps = pensionStandard(monthly);
  const half = (rate) => rate / 100 / 2;

  // 월 사회보험료(근로자 부담)
  const m = monthly > 0 ? {
    health: hs * half(healthRate),
    care: care40 ? hs * half(RATES.care) : 0,
    child: hs * half(RATES.child),
    pension: ps * half(RATES.pension),
    employment: monthly * (RATES.employment / 100),
  } : { health: 0, care: 0, child: 0, pension: 0, employment: 0 };

  // 상여 사회보험료: 標準賞与額(1,000엔 미만 버림), 건강보험 연 573만 한도, 연금 1회 150만 한도
  const perBonus = bonusCount ? floor1000(bonus / bonusCount) : 0;
  const healthBonusBase = Math.min(perBonus * bonusCount, 5_730_000);
  const pensionBonusBase = Math.min(perBonus, 1_500_000) * bonusCount;
  const b = {
    health: healthBonusBase * half(healthRate),
    care: care40 ? healthBonusBase * half(RATES.care) : 0,
    child: healthBonusBase * half(RATES.child),
    pension: pensionBonusBase * half(RATES.pension),
    employment: bonus * (RATES.employment / 100),
  };

  const annualSI = {};
  for (const k of Object.keys(m)) annualSI[k] = Math.round(m[k]) * 12 + Math.round(b[k]);
  const siTotal = Object.values(annualSI).reduce((a, c) => a + c, 0);

  const gross = monthly * 12 + bonus;

  // 소득세
  const salaryIncome = Math.max(0, gross - salaryDeduction(gross));
  const taxable = floor1000(salaryIncome - siTotal - basicDeduction(salaryIncome));
  const itax = incomeTax(taxable);

  // 주민세 (같은 연봉이 전년도에도 있었다고 가정)
  const rSalaryIncome = Math.max(0, gross - residentSalaryDeduction(gross));
  let resident = 0, residentIncomePart = 0;
  if (!firstYear && rSalaryIncome > 450_000) {
    const rTaxable = floor1000(rSalaryIncome - siTotal - residentBasicDeduction(rSalaryIncome));
    residentIncomePart = Math.max(0, Math.floor((rTaxable * 0.10 - (rTaxable > 0 ? 2_500 : 0)) / 100) * 100);
    resident = residentIncomePart + 5_000;
  }

  const net = gross - siTotal - itax - resident;
  return {
    gross, net, siTotal, incomeTax: itax, resident, residentIncomePart, taxable,
    marginalRate: taxable > 0 ? incomeTaxRate(taxable) : 0,
    annualSI, monthlySI: Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Math.round(v)])),
    healthStd: hs, pensionStd: ps,
    monthlyNet: monthly - Object.values(m).reduce((a, c) => a + Math.round(c), 0) - itax / 12 - resident / 12,
  };
}

/**
 * ふるさと納税 자기부담 2,000엔으로 끝나는 기부 한도(추정)
 * = 住民税所得割 × 20% ÷ (90% − 소득세 한계세율 × 1.021) + 2,000
 */
export function furusatoLimit(result) {
  const { residentIncomePart, marginalRate } = result;
  if (residentIncomePart <= 0) return 0;
  const limit = (residentIncomePart * 0.2) / (0.9 - marginalRate * 1.021) + 2000;
  return Math.floor(limit / 1000) * 1000;
}
