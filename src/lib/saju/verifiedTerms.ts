// @ts-expect-error lunar-javascript ships no type declarations
import { Solar } from "lunar-javascript";

/**
 * lunar-javascript computes solar-term instants without any timezone handling of
 * its own: the y/m/d/h/mi/s digits you pass in and get back are plain civil-time
 * labels. Empirically cross-checked against KASI-derived 만세력 data (e.g. 1990
 * 입춘 = 2월 4일 11:14 KST), the library's ephemeris is calibrated so that those
 * labels represent China Standard Time (UTC+8) — NOT true UTC and NOT KST. To get
 * a real UTC instant we must subtract 8 hours from what it reports.
 */
const LIBRARY_LABEL_UTC_OFFSET_HOURS = 8;

// The library reuses each solar term's Chinese name across the ~14-month window
// returned by getJieQiTable(), but disambiguates duplicate object keys by using a
// pinyin constant for the earlier occurrence. Both must map back to the same term.
const PINYIN_TO_CHINESE: Record<string, string> = {
  DA_XUE: "大雪",
  DONG_ZHI: "冬至",
  XIAO_HAN: "小寒",
  DA_HAN: "大寒",
  LI_CHUN: "立春",
  YU_SHUI: "雨水",
  JING_ZHE: "惊蛰",
};

// The 12 "절" (month-boundary) terms, in the same m=0..11 order used by calculate.ts
// (0 = 입춘/인월 ... 11 = 소한/축월).
const MONTH_TERM_CHINESE_BY_INDEX = [
  "立春", // 입춘
  "惊蛰", // 경칩
  "清明", // 청명
  "立夏", // 입하
  "芒种", // 망종
  "小暑", // 소서
  "立秋", // 입추
  "白露", // 백로
  "寒露", // 한로
  "立冬", // 입동
  "大雪", // 대설
  "小寒", // 소한
];
const CHINESE_TO_MONTH_INDEX = new Map(MONTH_TERM_CHINESE_BY_INDEX.map((name, i) => [name, i]));

export interface TermInstant {
  /** 0 = 입춘 ... 11 = 소한 */
  m: number;
  /** true UTC epoch ms of the term's exact crossing instant */
  utcMs: number;
}

/**
 * Returns the 12 month-boundary term instants (true UTC) that fall within the
 * 절기 year `Y` (i.e. starting at Y's 입춘 through Y's 소한, which lands in
 * January of Y+1).
 */
export function getMonthTermInstantsForSajuYear(Y: number): TermInstant[] {
  // Anchoring the query at July 1 of Y reliably returns a table spanning
  // roughly Dec(Y-1) through Mar(Y+1), which covers all 12 of Y's month terms.
  const solar = Solar.fromYmdHms(Y, 7, 1, 12, 0, 0);
  const table = solar.getLunar().getJieQiTable();

  const results: TermInstant[] = [];
  for (const key of Object.keys(table)) {
    const chineseName = PINYIN_TO_CHINESE[key] ?? key;
    const m = CHINESE_TO_MONTH_INDEX.get(chineseName);
    if (m === undefined) continue; // not one of the 12 month-boundary terms (i.e. a mid-month 氣)

    const termSolar = table[key];
    const calendarYear = termSolar.getYear();
    // Only keep the occurrence that actually belongs to saju-year Y: 입춘..대설 in
    // calendar year Y itself, and 소한 in January of Y+1.
    const expectedCalendarYear = m === 11 ? Y + 1 : Y;
    if (calendarYear !== expectedCalendarYear) continue;

    const utcMs = Date.UTC(
      termSolar.getYear(),
      termSolar.getMonth() - 1,
      termSolar.getDay(),
      termSolar.getHour() - LIBRARY_LABEL_UTC_OFFSET_HOURS,
      termSolar.getMinute(),
      termSolar.getSecond()
    );
    results.push({ m, utcMs });
  }
  return results;
}
