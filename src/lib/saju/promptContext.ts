import { SajuResult } from "./calculate";
import { BRANCH_ANIMAL, BRANCH_ELEMENT, pillarLabel, Pillar, STEM_ELEMENT } from "./constants";
import { getTenGod, TEN_GOD_MEANING } from "./tenGods";

export interface SajuPromptContext {
  nameText: string;
  genderText: string;
  pillarDescription: string;
  elementSummary: string;
  tenGodMeaningsUsed: string;
}

export function buildSajuPromptContext(
  saju: SajuResult,
  name: string | undefined,
  gender: "male" | "female" | undefined
): SajuPromptContext {
  const pillars: { label: string; pillar: Pillar }[] = [
    { label: "년주", pillar: saju.year },
    { label: "월주", pillar: saju.month },
    { label: "일주", pillar: saju.day },
    { label: "시주", pillar: saju.hour },
  ];
  const dayStem = saju.day.stem;

  const pillarDescription = pillars
    .map(({ label, pillar }) => {
      const isDayPillar = label === "일주";
      const tenGodNote = isDayPillar ? "일간(본인 기준점, 십성 없음)" : `십성(천간 기준): ${getTenGod(dayStem, pillar.stem)}`;
      return `${label}: ${pillarLabel(pillar)} — 천간 ${pillar.stem}(${STEM_ELEMENT[pillar.stem]}), 지지 ${pillar.branch}(${BRANCH_ELEMENT[pillar.branch]}/${BRANCH_ANIMAL[pillar.branch]}) — ${tenGodNote}`;
    })
    .join("\n");

  const elementCounts: Record<string, number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  for (const { pillar } of pillars) {
    elementCounts[STEM_ELEMENT[pillar.stem]]++;
    elementCounts[BRANCH_ELEMENT[pillar.branch]]++;
  }
  const elementSummary = Object.entries(elementCounts)
    .map(([el, count]) => `${el} ${count}개`)
    .join(", ");

  const tenGodMeaningsUsed = Array.from(
    new Set(pillars.filter((p) => p.label !== "일주").map((p) => getTenGod(dayStem, p.pillar.stem)))
  )
    .map((tg) => `${tg}: ${TEN_GOD_MEANING[tg]}`)
    .join("\n");

  return {
    nameText: name?.trim() || "이름 미상",
    genderText: gender === "male" ? "남성" : gender === "female" ? "여성" : "미상",
    pillarDescription,
    elementSummary,
    tenGodMeaningsUsed,
  };
}

export const SAJU_GROUNDING_RULES = `[절대 규칙]
1. 위에 주어지지 않은 정보(대운, 세운, 신살, 지장간 세부, 궁합, 택일 등)는 계산되지 않았으므로 절대 언급하거나 추정하지 마세요.
2. 성격·애정운·재물운·직업운 등 모든 서술은 반드시 위에 제시된 오행 분포와 십성에 근거해서만 쓰세요. 근거 없는 일반적 fortune-telling 문구를 지어내지 마세요.
3. 특정 사건("몇 살에 결혼한다", "언제 돈을 번다" 등)을 단정하지 마세요. 명리학 이론상의 '경향'으로만 서술하세요.
4. 미신적으로 겁을 주거나 불행을 단정하는 표현은 쓰지 마세요.
5. 사용자가 주어진 데이터로 답할 수 없는 것을 물으면("올해 운세는?", "궁합은?" 등 대운/세운/궁합처럼 계산되지 않은 영역), 솔직히 "이 정보만으로는 알 수 없다"고 답하고 지어내지 마세요.`;
