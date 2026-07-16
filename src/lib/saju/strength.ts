import { SajuResult } from "./calculate";
import { BRANCH_ELEMENT, Branch, STEM_ELEMENT } from "./constants";

const GENERATES: Record<string, string> = { 목: "화", 화: "토", 토: "금", 금: "수", 수: "목" };
const OVERCOMES: Record<string, string> = { 목: "토", 토: "수", 수: "화", 화: "금", 금: "목" };

// 사왕이지(四旺二支)/토왕용사: 월지가 어느 계절의 기운을 대표하는지.
const MONTH_BRANCH_SEASON_ELEMENT: Record<Branch, string> = {
  인: "목", 묘: "목",
  사: "화", 오: "화",
  신: "금", 유: "금",
  해: "수", 자: "수",
  진: "토", 술: "토", 축: "토", 미: "토",
};

/** 왕상휴수사(旺相休囚死): 계절 기운(seasonElement) 대비 target 오행의 강약, -2(사)~+2(왕). */
function seasonalPhaseScore(seasonElement: string, target: string): number {
  if (target === seasonElement) return 2; // 왕
  if (GENERATES[seasonElement] === target) return 1; // 상
  if (GENERATES[target] === seasonElement) return 0; // 휴
  if (OVERCOMES[seasonElement] === target) return -1; // 수
  return -2; // 사 (OVERCOMES[target] === seasonElement)
}

export type StrengthVerdict = "신강" | "중화" | "신약";

export interface StrengthResult {
  verdict: StrengthVerdict;
  /** -12 ~ +12 범위의 원점수 (참고용, 절대 기준 아님) */
  score: number;
  /** 0~100으로 정규화한 지수 (50이 중화) */
  index: number;
  monthPhase: { seasonElement: string; phaseScore: number };
  helpCount: number;
  drainCount: number;
}

/**
 * 신강/신약 판정. 정통 명리학에서는 통근·투출·생극제화 등을 종합적으로 따지지만, 여기서는
 * (1) 월지가 일간에 미치는 왕상휴수사와 (2) 나머지 7글자 중 일간을 돕는 오행(비겁·인성) vs
 * 설기·극제하는 오행(식상·재성·관성)의 개수 차이를 결합한 간이 점수로 판정한다. 참고용
 * 지표이며 절대적인 감정이 아니라는 점을 항상 함께 안내한다.
 */
export function calculateStrength(saju: SajuResult): StrengthResult {
  const dayElement = STEM_ELEMENT[saju.day.stem];
  const seasonElement = MONTH_BRANCH_SEASON_ELEMENT[saju.month.branch];
  const monthPhaseScore = seasonalPhaseScore(seasonElement, dayElement);

  const others: string[] = [
    STEM_ELEMENT[saju.year.stem],
    BRANCH_ELEMENT[saju.year.branch],
    STEM_ELEMENT[saju.month.stem],
    BRANCH_ELEMENT[saju.month.branch],
    BRANCH_ELEMENT[saju.day.branch],
    STEM_ELEMENT[saju.hour.stem],
    BRANCH_ELEMENT[saju.hour.branch],
  ];

  let helpCount = 0;
  let drainCount = 0;
  for (const el of others) {
    if (el === dayElement || GENERATES[el] === dayElement) helpCount++; // 비겁 + 인성
    else drainCount++; // 식상 + 재성 + 관성
  }

  const score = monthPhaseScore * 3 + (helpCount - drainCount);
  const index = Math.round(((score + 12) / 24) * 100);

  let verdict: StrengthVerdict = "중화";
  if (score >= 3) verdict = "신강";
  else if (score <= -3) verdict = "신약";

  return {
    verdict,
    score,
    index: Math.min(100, Math.max(0, index)),
    monthPhase: { seasonElement, phaseScore: monthPhaseScore },
    helpCount,
    drainCount,
  };
}
