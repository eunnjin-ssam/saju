// @ts-expect-error lunar-javascript ships no type declarations
import { Solar } from "lunar-javascript";
import { BirthInput } from "./calculate";
import { makePillar, Pillar } from "./constants";

const LIBRARY_LABEL_UTC_OFFSET_HOURS = 8;
const KST_OFFSET_HOURS = 9;

const HANJA_TO_HANGUL: Record<string, string> = {
  甲: "갑", 乙: "을", 丙: "병", 丁: "정", 戊: "무", 己: "기", 庚: "경", 辛: "신", 壬: "임", 癸: "계",
  子: "자", 丑: "축", 寅: "인", 卯: "묘", 辰: "진", 巳: "사", 午: "오", 未: "미", 申: "신", 酉: "유", 戌: "술", 亥: "해",
};
const STEM_INDEX: Record<string, number> = { 갑: 0, 을: 1, 병: 2, 정: 3, 무: 4, 기: 5, 경: 6, 신: 7, 임: 8, 계: 9 };
const BRANCH_INDEX: Record<string, number> = { 자: 0, 축: 1, 인: 2, 묘: 3, 진: 4, 사: 5, 오: 6, 미: 7, 신: 8, 유: 9, 술: 10, 해: 11 };

function ganZhiToPillar(hanja: string): Pillar {
  const hangul = hanja
    .split("")
    .map((c) => HANJA_TO_HANGUL[c] ?? c)
    .join("");
  const stemChar = hangul[0];
  const branchChar = hangul[1];
  return makePillar(STEM_INDEX[stemChar], BRANCH_INDEX[branchChar]);
}

export interface GreatLuckPeriod {
  /** 이 대운이 시작되는 만 나이 */
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  pillar: Pillar;
}

export interface GreatLuckResult {
  /** 순행(forward) 여부 */
  forward: boolean;
  /** 대운수: 최초 대운이 시작되는 나이 (년/월/일 근사치 포함 문자열) */
  startAgeDescription: string;
  firstStartDate: string;
  periods: GreatLuckPeriod[];
}

/**
 * 대운(10년 단위 큰 흐름)은 lunar-javascript의 검증된 EightChar.getYun() 구현을 그대로
 * 사용한다 — 대운 기산일(가장 가까운 절기까지의 거리) 계산은 오차가 나면 이후 모든 대운
 * 나이가 통째로 밀리는, 자체 근사식으로 재구현하기에는 리스크가 큰 영역이라 직접 계산을
 * 피했다.
 */
export function calculateGreatLuck({ date, time }: BirthInput, gender: "male" | "female"): GreatLuckResult {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const birthUtcMs = Date.UTC(y, mo - 1, d, h, mi) - KST_OFFSET_HOURS * 3600 * 1000;

  // Feed the library the CST-equivalent civil digits for this true UTC instant (see
  // verifiedTerms.ts for why: the library's civil-time labels are calibrated to UTC+8).
  const libraryMs = birthUtcMs + LIBRARY_LABEL_UTC_OFFSET_HOURS * 3600 * 1000;
  const libDate = new Date(libraryMs);
  const solar = Solar.fromYmdHms(
    libDate.getUTCFullYear(),
    libDate.getUTCMonth() + 1,
    libDate.getUTCDate(),
    libDate.getUTCHours(),
    libDate.getUTCMinutes(),
    libDate.getUTCSeconds()
  );
  const eightChar = solar.getLunar().getEightChar();
  eightChar.setSect(2);

  const yun = eightChar.getYun(gender === "male" ? 1 : 0, 2);
  const daYunList = yun.getDaYun() as {
    getStartYear: () => number;
    getEndYear: () => number;
    getGanZhi: () => string;
    getStartAge: () => number;
    getEndAge: () => number;
  }[];

  // Index 0 is the pre-대운 childhood period (no ganzhi); the real 10-year periods start
  // at index 1.
  const periods: GreatLuckPeriod[] = daYunList
    .slice(1, 9)
    .filter((dy) => dy.getGanZhi())
    .map((dy) => ({
      startAge: dy.getStartAge(),
      endAge: dy.getEndAge(),
      startYear: dy.getStartYear(),
      endYear: dy.getEndYear(),
      pillar: ganZhiToPillar(dy.getGanZhi()),
    }));

  return {
    forward: yun.isForward(),
    startAgeDescription: `만 ${yun.getStartYear()}세 ${yun.getStartMonth()}개월 ${yun.getStartDay()}일`,
    firstStartDate: yun.getStartSolar().toYmd(),
    periods,
  };
}
