import { calculateSaju } from "./calculate";
import { Pillar } from "./constants";

/**
 * 세운(歲運, 한 해의 흐름): 해당 연도 중반(7월 1일)을 기준으로 해당 절기년(사주상 연도)의
 * 년주를 그대로 가져온다. 사주의 "연도 경계"는 1월 1일이 아니라 입춘이므로, 정월 초 며칠은
 * 전년도 세운이 적용될 수 있다는 점을 항상 함께 안내해야 한다.
 */
export function getYearFortune(calendarYear: number): { pillar: Pillar; note: string } {
  const result = calculateSaju({ date: `${calendarYear}-07-01`, time: "12:00" });
  return {
    pillar: result.year,
    note: "절기(입춘) 기준이므로, 1월 초~입춘 이전 며칠은 전년도 세운이 적용됩니다.",
  };
}

/**
 * 월운(月運, 한 달의 흐름): 해당 연/월 중반(15일)을 기준으로 월주를 가져온다. 마찬가지로
 * 월의 경계는 1일이 아니라 해당 월의 절기(節氣) 시작일이므로 월초/월말 며칠은 다를 수 있다.
 */
export function getMonthFortune(calendarYear: number, calendarMonth: number): { pillar: Pillar; note: string } {
  const mm = String(calendarMonth).padStart(2, "0");
  const result = calculateSaju({ date: `${calendarYear}-${mm}-15`, time: "12:00" });
  return {
    pillar: result.month,
    note: "월의 경계는 절기 시작일이므로, 월초/월말 며칠은 앞뒤 달의 월운이 적용될 수 있습니다.",
  };
}
