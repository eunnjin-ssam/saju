import { convertToModelMessages, stepCountIs, streamText, tool, UIMessage } from "ai";
import { z } from "zod";
import { calculateSaju } from "@/lib/saju/calculate";
import { pillarLabel } from "@/lib/saju/constants";
import { getMonthFortune, getYearFortune } from "@/lib/saju/cycleLuck";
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

  const birth = { date: body.date, time: body.time };
  const saju = calculateSaju(birth);
  const ctx = buildSajuPromptContext(saju, birth, body.name, body.gender);

  const system = `당신은 사주명리학 상담가입니다. 사용자는 아래 사주를 이미 확인했고, 이에 대해 궁금한 점을 채팅으로 물어봅니다. 반드시 아래 데이터에 근거해서만 답하고, 데이터에 없는 내용은 절대로 지어내지 마세요. 사용자는 명리학 용어를 모른다고 가정하고 쉽게 풀어 설명하세요.

[의뢰인 정보]
이름: ${ctx.nameText}
성별: ${ctx.genderText}
생년월일시(양력, 한국시간): ${body.date} ${body.time}

[사주 네 기둥]
${ctx.pillarDescription}

[오행 분포]
${ctx.elementSummary}

[십성]
${ctx.tenGodMeaningsUsed}

[신강/신약]
${ctx.strengthDescription}

[용신 후보]
${ctx.yongsinDescription}

[신살/길성]
${ctx.sinsalDescription}

[대운]
${ctx.greatLuckDescription}

[올해 세운]
${ctx.currentYearFortuneDescription}

${SAJU_GROUNDING_RULES}

[도구 사용 지침]
- 사용자가 특정 연도의 세운이나 특정 연/월의 월운을 물으면 반드시 getYearFortune / getMonthFortune 도구를 호출해 정확히 계산한 뒤 답하세요. 추측하지 마세요.

[대화 지침]
- 답변은 간결하게, 2~6문장 내외로 하세요 (표로 정리가 필요하면 예외).
- 사주와 무관한 질문에는 정중히 사주 상담 범위가 아니라고 답하세요.`;

  const result = streamText({
    model: "anthropic/claude-sonnet-5",
    system,
    messages: await convertToModelMessages(body.messages),
    stopWhen: stepCountIs(5),
    tools: {
      getYearFortune: tool({
        description: "특정 연도(양력)의 세운(년간지)을 정확히 계산합니다.",
        inputSchema: z.object({ year: z.number().int().describe("조회할 서기 연도, 예: 2026") }),
        execute: async ({ year }) => {
          const r = getYearFortune(year);
          return { year, ganzhi: pillarLabel(r.pillar), note: r.note };
        },
      }),
      getMonthFortune: tool({
        description: "특정 연/월(양력)의 월운(월간지)을 정확히 계산합니다.",
        inputSchema: z.object({
          year: z.number().int().describe("조회할 서기 연도"),
          month: z.number().int().min(1).max(12).describe("조회할 월 (1-12)"),
        }),
        execute: async ({ year, month }) => {
          const r = getMonthFortune(year, month);
          return { year, month, ganzhi: pillarLabel(r.pillar), note: r.note };
        },
      }),
    },
    onError: ({ error }) => {
      console.error("[saju/chat] AI response failed:", error);
    },
  });

  return result.toUIMessageStreamResponse();
}
