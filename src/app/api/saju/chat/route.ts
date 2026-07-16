import { convertToModelMessages, streamText, UIMessage } from "ai";
import { calculateSaju } from "@/lib/saju/calculate";
import { buildSajuPromptContext, SAJU_GROUNDING_RULES } from "@/lib/saju/promptContext";

export const runtime = "nodejs";

interface RequestBody {
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  name?: string;
  gender?: "male" | "female";
  messages: UIMessage[];
}

export async function POST(req: Request) {
  const body = (await req.json()) as Partial<RequestBody>;

  if (!body.date || !body.time || !body.messages) {
    return Response.json({ error: "date, time, messages는 필수입니다." }, { status: 400 });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date) || !/^\d{2}:\d{2}$/.test(body.time)) {
    return Response.json({ error: "date는 YYYY-MM-DD, time은 HH:mm 형식이어야 합니다." }, { status: 400 });
  }

  const saju = calculateSaju({ date: body.date, time: body.time });
  const ctx = buildSajuPromptContext(saju, body.name, body.gender);

  const system = `당신은 사주명리학 상담가입니다. 사용자는 아래 사주를 이미 확인했고, 이에 대해 궁금한 점을 채팅으로 물어봅니다. 반드시 아래 데이터에 근거해서만 답하고, 데이터에 없는 내용은 절대로 지어내지 마세요.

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

[대화 지침]
- 답변은 간결하게, 2~5문장 내외로 하세요 (표로 정리가 필요하면 예외).
- 사주와 무관한 질문에는 정중히 사주 상담 범위가 아니라고 답하세요.`;

  const result = streamText({
    model: "anthropic/claude-sonnet-5",
    system,
    messages: await convertToModelMessages(body.messages),
    onError: ({ error }) => {
      console.error("[saju/chat] AI response failed:", error);
    },
  });

  return result.toUIMessageStreamResponse();
}
