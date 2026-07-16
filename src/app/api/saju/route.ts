import { streamText } from "ai";
import { calculateSaju } from "@/lib/saju/calculate";
import { buildSajuPromptContext, SAJU_GROUNDING_RULES } from "@/lib/saju/promptContext";

export const runtime = "nodejs";

interface RequestBody {
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  name?: string;
  gender?: "male" | "female";
}

export async function POST(req: Request) {
  const body = (await req.json()) as Partial<RequestBody>;

  if (!body.date || !body.time) {
    return Response.json({ error: "date와 time은 필수입니다." }, { status: 400 });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date) || !/^\d{2}:\d{2}$/.test(body.time)) {
    return Response.json({ error: "date는 YYYY-MM-DD, time은 HH:mm 형식이어야 합니다." }, { status: 400 });
  }

  const birth = { date: body.date, time: body.time };
  const saju = calculateSaju(birth);
  const ctx = buildSajuPromptContext(saju, birth, body.name, body.gender);

  const prompt = `당신은 사주명리학 해설가입니다. 아래는 이미 정확히 계산이 끝난 사주 데이터입니다. 반드시 이 데이터에 근거해서만 해석하고, 데이터에 없는 내용은 절대로 지어내지 마세요. 이 해석을 처음 읽는 사람은 명리학 용어를 전혀 모른다고 가정하고, 어려운 용어가 나올 때마다 쉬운 말로 풀어서 설명하세요.

[의뢰인 정보]
이름: ${ctx.nameText}
성별: ${ctx.genderText}
생년월일시(양력, 한국시간): ${body.date} ${body.time}

[사주 네 기둥 — 이미 계산 완료, 재계산 금지, 그대로 인용]
${ctx.pillarDescription}

[오행 분포 — 이미 계산 완료]
${ctx.elementSummary}

[이번 사주에 나타난 십성과 그 의미 — 명리학의 표준 정의, 이 범위 내에서만 서술]
${ctx.tenGodMeaningsUsed}

[신강/신약 — 이미 계산 완료]
${ctx.strengthDescription}

[용신 후보 — 이미 계산 완료]
${ctx.yongsinDescription}

[신살/길성 — 이미 계산 완료]
${ctx.sinsalDescription}

[대운 — 이미 계산 완료]
${ctx.greatLuckDescription}

[올해 세운 — 이미 계산 완료]
${ctx.currentYearFortuneDescription}

${SAJU_GROUNDING_RULES}

[작성 지침]
- 아래 순서로 마크다운 소제목(##)을 사용해 작성하세요:
  1) 사주 개요 (네 기둥과 일간 소개)
  2) 성격과 기질 (십성 근거 명시, 용어 풀이 포함)
  3) 오행 균형
  4) 신강/신약 (지수와 의미를 쉽게 설명)
  5) 용신 (개념을 쉽게 설명하고 후보 오행 안내)
  6) 신살/길성 (있는 것만, 용어 풀이 포함)
  7) 대운의 흐름 (대운이 무엇인지 먼저 쉽게 설명한 뒤, 방향과 전체 흐름, 특히 현재 대운을 짚어주기)
  8) 올해 세운
  9) 애정운 · 재물운 · 직업/진로운 (십성·용신 근거 명시)
  10) 총평 및 조언
- 각 항목에서 어떤 데이터에 근거했는지 자연스럽게 문장에 드러내세요.
- 특히 9) 애정운·재물운·직업/진로운과 10) 총평 및 조언은 이 해석에서 사용자가 가장 궁금해하는 부분입니다. 데이터에 근거하되, 구체적이고 실용적인 조언(성향에 맞는 접근 방식, 주의할 점, 살리면 좋은 강점 등)을 자신감 있게 제시하세요. 매 문단 끝마다 한계를 되풀이해서 언급하지 마세요.
- 전체 분량은 1600~2200자 내외로, 너무 축약하지 말고 충분히 자세하게 작성하세요.`;

  const result = streamText({
    model: "anthropic/claude-sonnet-5",
    prompt,
    onError: ({ error }) => {
      console.error("[saju] AI interpretation failed:", error);
    },
  });

  return result.toTextStreamResponse();
}
