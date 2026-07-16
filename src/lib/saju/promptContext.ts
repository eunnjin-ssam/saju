import { BirthInput, SajuResult } from "./calculate";
import { BRANCH_ANIMAL, BRANCH_ELEMENT, pillarLabel, Pillar, STEM_ELEMENT } from "./constants";
import { getYearFortune } from "./cycleLuck";
import { calculateGreatLuck } from "./greatLuck";
import { calculateSinsal } from "./sinsal";
import { calculateStrength } from "./strength";
import { getTenGod, TEN_GOD_MEANING } from "./tenGods";
import { suggestYongsin } from "./yongsin";

export interface SajuPromptContext {
  nameText: string;
  genderText: string;
  pillarDescription: string;
  elementSummary: string;
  tenGodMeaningsUsed: string;
  strengthDescription: string;
  yongsinDescription: string;
  sinsalDescription: string;
  greatLuckDescription: string;
  currentYearFortuneDescription: string;
}

export function buildSajuPromptContext(
  saju: SajuResult,
  birth: BirthInput,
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

  const strength = calculateStrength(saju);
  const strengthDescription = `판정: ${strength.verdict} (지수 ${strength.index}/100, 50이 중화)
근거: 월지(${saju.month.branch})의 계절 기운은 ${strength.monthPhase.seasonElement}이며, 일간 기준 왕상휴수사 점수는 ${strength.monthPhase.phaseScore >= 0 ? "+" : ""}${strength.monthPhase.phaseScore}입니다. 나머지 7글자 중 일간을 돕는 오행(비겁·인성)이 ${strength.helpCount}개, 설기·제어하는 오행(식상·재성·관성)이 ${strength.drainCount}개입니다.
(이 판정은 월지 왕상휴수사 + 오행 개수 기반의 간이 지표이며, 통근·투출 등을 모두 반영한 정밀 감정은 아닙니다.)`;

  const yongsin = suggestYongsin(saju, strength);
  const yongsinDescription = `방법: ${yongsin.method}
후보 오행: ${yongsin.candidates.length > 0 ? yongsin.candidates.join(", ") : "뚜렷한 후보 없음"}
설명: ${yongsin.note}`;

  const sinsalList = calculateSinsal(saju);
  const sinsalDescription =
    sinsalList.length > 0
      ? sinsalList.map((s) => `${s.name}(${s.type}, ${s.foundIn.join("; ")}): ${s.description}`).join("\n")
      : "이번 계산 범위(천을귀인·역마살·도화살·화개살·양인살·원진살) 안에서는 해당되는 신살이 없습니다.";

  let greatLuckDescription: string;
  if (gender) {
    const gl = calculateGreatLuck(birth, gender);
    const periodsText = gl.periods
      .map((p) => `${p.startAge}~${p.endAge}세(${p.startYear}~${p.endYear}년): ${pillarLabel(p.pillar)}`)
      .join(", ");
    const birthYear = Number(birth.date.slice(0, 4));
    const today = new Date();
    const currentAge = today.getFullYear() - birthYear + 1; // 한국식 만 나이에 가까운 근사치
    const currentPeriod = gl.periods.find((p) => currentAge >= p.startAge && currentAge <= p.endAge);
    greatLuckDescription = `대운수(첫 대운이 시작되는 나이): ${gl.startAgeDescription} (${gl.firstStartDate}부터), 방향: ${gl.forward ? "순행" : "역행"}
대운 목록: ${periodsText}
${currentPeriod ? `현재(만 약 ${currentAge}세 기준) 해당 대운: ${pillarLabel(currentPeriod.pillar)} (${currentPeriod.startAge}~${currentPeriod.endAge}세)` : "현재 나이는 첫 대운 시작 전이거나 계산된 대운 범위를 벗어납니다."}`;
  } else {
    greatLuckDescription = "성별 정보가 없어 대운(순행/역행 방향이 성별에 따라 달라짐)을 계산하지 않았습니다.";
  }

  const now = new Date();
  const thisYear = now.getFullYear();
  const yearFortune = getYearFortune(thisYear);
  const currentYearFortuneDescription = `${thisYear}년 세운: ${pillarLabel(yearFortune.pillar)} (${yearFortune.note})`;

  return {
    nameText: name?.trim() || "이름 미상",
    genderText: gender === "male" ? "남성" : gender === "female" ? "여성" : "미상",
    pillarDescription,
    elementSummary,
    tenGodMeaningsUsed,
    strengthDescription,
    yongsinDescription,
    sinsalDescription,
    greatLuckDescription,
    currentYearFortuneDescription,
  };
}

export const SAJU_GROUNDING_RULES = `[근거 규칙 — 무엇을 지어내면 안 되는가]
1. 위에 주어지지 않은 구체적 사실(월운 상세, 특정 미래 연도의 세운, 궁합, 택일, 존재하지 않는 십성·신살 등)은 계산되지 않았으므로 지어내지 마세요. 채팅 중 필요하면 도구(tool)를 사용해 정확히 계산하세요.
2. 성격·애정운·재물운·직업운 등의 해석은 위에 제시된 오행·십성·신강신약·신살·대운·용신 데이터에서 출발해야 합니다. 데이터와 모순되는 내용을 지어내지 마세요.
3. 특정 사건의 정확한 시점("몇 살에 결혼한다", "몇 년도에 돈을 번다" 등)을 확정된 사실처럼 단정하지 마세요.
4. 미신적으로 겁을 주거나 불행을 단정하는 표현은 쓰지 마세요.
5. 사용자가 이 데이터로 답할 수 없는 구체적 질문(정확한 궁합, 정확한 사건 시점 등)을 하면 그 질문에 한해 "이 정보만으로는 알 수 없다"고 답하세요.
6. 일반인이 낯설어할 용어(십성 이름, 신강/신약, 용신, 신살, 대운 등)가 처음 등장할 때는 괄호나 짧은 문장으로 쉬운 말 뜻풀이를 붙이세요.

[톤 규칙 — 위 규칙을 핑계로 무성의해지지 말 것]
7. 신강신약·용신·신살 계산은 간이 방법론이지만, 그렇다고 매 문단마다 "간이 계산이라 단정할 수 없다", "이 데이터로는 알 수 없다" 같은 면책 문구를 반복하지 마세요. 방법론에 대한 언급은 전체 답변에서 많아야 한두 번이면 충분합니다.
8. 사용자가 원하는 것은 실제로 도움이 되는, 구체적이고 자신감 있는 해석입니다. 계산된 데이터(십성·오행·신강신약·용신·신살·대운·세운)를 근거로 성격의 구체적인 특징, 어울리는 직업 분야나 일하는 방식, 재물을 다루는 습관, 관계에서의 태도, 지금 대운/세운이 어떤 국면인지 등을 분명하고 실용적인 조언으로 제시하세요. "~할 수도 있습니다" 같은 애매한 표현을 줄이고, 데이터가 가리키는 방향을 분명히 말하세요.
9. 애매하게 얼버무리는 결론(중화라 특정할 수 없다 등)이 나오더라도, 그 자체를 하나의 특징으로 적극적으로 해석하세요. 예: 용신 후보가 뚜렷하지 않다면 "특정 오행에 의존하지 않고 다양한 환경에 두루 적응하는 유연함이 강점"처럼 실질적인 조언으로 바꿔 제시하세요.`;
