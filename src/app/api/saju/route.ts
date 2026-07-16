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

  const saju = calculateSaju({ date: body.date, time: body.time });
  const ctx = buildSajuPromptContext(saju, body.name, body.gender);

  const prompt = `당신은 사주명리학 해설가입니다. 아래는 이미 정확히 계산이 끝난 사주 데이터입니다. 반드시 이 데이터에 근거해서만 해석하고, 데이터에 없는 내용은 절대로 지어내지 마세요.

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

${SAJU_GROUNDING_RULES}

[작성 지침]
- 아래 순서로 마크다운 소제목(##)을 사용해 작성하세요: 1) 사주 개요 2) 성격과 기질(십성 근거 명시) 3) 오행 균형 4) 애정운(십성 근거 명시) 5) 재물운(십성 근거 명시) 6) 직업/진로운(십성 근거 명시) 7) 총평 및 조언
- 각 항목에서 어떤 십성 또는 오행 데이터에 근거했는지 자연스럽게 문장에 드러내세요 (예: "정재가 있어 ~").
- 전체 분량은 800~1200자 내외로 작성하세요.`;

  const result = streamText({
    model: "anthropic/claude-sonnet-5",
    prompt,
    onError: ({ error }) => {
      console.error("[saju] AI interpretation failed:", error);
    },
  });

  return result.toTextStreamResponse();
}
