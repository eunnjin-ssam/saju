import { STEM_ELEMENT, STEM_YINYANG, Stem } from "./constants";

export type TenGod = "비견" | "겁재" | "식신" | "상관" | "편재" | "정재" | "편관" | "정관" | "편인" | "정인";

const GENERATES: Record<string, string> = { 목: "화", 화: "토", 토: "금", 금: "수", 수: "목" };
const OVERCOMES: Record<string, string> = { 목: "토", 토: "수", 수: "화", 화: "금", 금: "목" };

/** 십성(十星): otherStem이 dayStem(일간)과 맺는 관계. 오행 생극 + 음양 동이로 결정되는
 * 명리학의 표준 규칙이며, 자의적 해석이 개입할 여지가 없는 결정론적 계산이다. */
export function getTenGod(dayStem: Stem, otherStem: Stem): TenGod {
  const dayElement = STEM_ELEMENT[dayStem];
  const dayYinYang = STEM_YINYANG[dayStem];
  const element = STEM_ELEMENT[otherStem];
  const yinYang = STEM_YINYANG[otherStem];
  const sameYinYang = dayYinYang === yinYang;

  if (element === dayElement) return sameYinYang ? "비견" : "겁재";
  if (GENERATES[dayElement] === element) return sameYinYang ? "식신" : "상관";
  if (OVERCOMES[dayElement] === element) return sameYinYang ? "편재" : "정재";
  if (OVERCOMES[element] === dayElement) return sameYinYang ? "편관" : "정관";
  if (GENERATES[element] === dayElement) return sameYinYang ? "편인" : "정인";
  throw new Error(`unreachable: ${dayStem} vs ${otherStem}`);
}

export const TEN_GOD_MEANING: Record<TenGod, string> = {
  비견: "형제·동료운, 자립심과 협력",
  겁재: "경쟁심, 재물의 유출입, 추진력",
  식신: "표현력, 여유, 의식주의 안정",
  상관: "재능과 개성, 규범에 대한 도전",
  편재: "유동적 재물, 사업 수완",
  정재: "안정적 재물, 성실한 축적",
  편관: "도전과 통제력, 압박 속 추진력 (칠살)",
  정관: "명예·직위, 원칙과 책임감",
  편인: "독특한 사고, 직관, 변형된 학습",
  정인: "정통 학문, 후원, 보호받는 안정",
};
