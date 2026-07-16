import { SajuResult } from "./calculate";
import { BRANCH_ELEMENT, STEM_ELEMENT } from "./constants";
import { StrengthResult } from "./strength";

const GENERATES: Record<string, string> = { 목: "화", 화: "토", 토: "금", 금: "수", 수: "목" };
const OVERCOMES: Record<string, string> = { 목: "토", 토: "수", 수: "화", 화: "금", 금: "목" };

export interface YongsinResult {
  method: "억부법(간이)";
  candidates: string[];
  note: string;
}

/**
 * 억부법(抑扶法) 기반의 간이 용신 후보 제안. 신강하면 일간의 기운을 덜어내거나 억제하는
 * 오행(식상·재성·관성)을, 신약하면 일간을 돕는 오행(인성·비겁)을 후보로 삼는 가장 기초적인
 * 방식이다. 실제로는 조후(계절 한난조습)·격국·통관 등을 함께 따져야 하므로, 여기서는 "이
 * 사주에 실제로 존재하는" 후보 오행만 제시하고 확정적 용신 감정으로 단정하지 않는다.
 */
export function suggestYongsin(saju: SajuResult, strength: StrengthResult): YongsinResult {
  const dayElement = STEM_ELEMENT[saju.day.stem];
  const presentElements = new Set(
    [saju.year, saju.month, saju.hour].flatMap((p) => [STEM_ELEMENT[p.stem], BRANCH_ELEMENT[p.branch]])
  );
  presentElements.add(BRANCH_ELEMENT[saju.day.branch]);

  const drainGroup = [GENERATES[dayElement], OVERCOMES[dayElement], Object.keys(OVERCOMES).find((e) => OVERCOMES[e] === dayElement)!].filter(
    (el, i, arr) => el && arr.indexOf(el) === i
  );
  const helpGroup = [dayElement, Object.keys(GENERATES).find((e) => GENERATES[e] === dayElement)!].filter(
    (el, i, arr) => el && arr.indexOf(el) === i
  );

  if (strength.verdict === "신강") {
    const candidates = drainGroup.filter((el) => presentElements.has(el));
    return {
      method: "억부법(간이)",
      candidates,
      note:
        candidates.length > 0
          ? "일간의 기운이 강한 편이라, 이를 설기하거나 제어하는 오행(식상·재성·관성 계열)을 용신 후보로 봅니다."
          : "일간을 억제할 오행이 사주 원국에 뚜렷하게 보이지 않아, 대운·세운에서 들어오는 기운을 함께 살펴야 합니다.",
    };
  }
  if (strength.verdict === "신약") {
    const candidates = helpGroup.filter((el) => presentElements.has(el));
    return {
      method: "억부법(간이)",
      candidates,
      note:
        candidates.length > 0
          ? "일간의 기운이 약한 편이라, 이를 돕는 오행(인성·비겁 계열)을 용신 후보로 봅니다."
          : "일간을 도울 오행이 사주 원국에 뚜렷하게 보이지 않아, 대운·세운에서 들어오는 기운을 함께 살펴야 합니다.",
    };
  }
  return {
    method: "억부법(간이)",
    candidates: [],
    note: "오행 세력이 비교적 균형 잡혀 있어(중화), 억부법만으로 특정 용신을 강하게 지목하기 어렵습니다. 이런 경우 계절적 한난조습(조후)까지 함께 봐야 하는데, 이는 이 앱의 계산 범위 밖입니다.",
  };
}
