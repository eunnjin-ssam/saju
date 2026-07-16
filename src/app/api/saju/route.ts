import { streamText } from "ai";
import { calculateSaju } from "@/lib/saju/calculate";
import { pillarLabel, STEM_ELEMENT, BRANCH_ELEMENT, BRANCH_ANIMAL, Pillar } from "@/lib/saju/constants";
import { getTenGod, TEN_GOD_MEANING } from "@/lib/saju/tenGods";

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

  const genderText = body.gender === "male" ? "남성" : body.gender === "female" ? "여성" : "미상";
  const nameText = body.name?.trim() || "이름 미상";

  const prompt = `당신은 사주명리학 해설가입니다. 아래는 이미 정확히 계산이 끝난 사주 데이터입니다. 반드시 이 데이터에 근거해서만 해석하고, 데이터에 없는 내용은 절대로 지어내지 마세요.

[의뢰인 정보]
이름: ${nameText}
성별: ${genderText}
생년월일시(양력, 한국시간): ${body.date} ${body.time}

[사주 네 기둥 — 이미 계산 완료, 재계산 금지, 그대로 인용]
${pillarDescription}

[오행 분포 — 이미 계산 완료]
${elementSummary}

[이번 사주에 나타난 십성과 그 의미 — 명리학의 표준 정의, 이 범위 내에서만 서술]
${tenGodMeaningsUsed}

[절대 규칙]
1. 위에 주어지지 않은 정보(대운, 세운, 신살, 지장간 세부, 궁합, 택일 등)는 계산되지 않았으므로 절대 언급하거나 추정하지 마세요.
2. 성격·애정운·재물운·직업운 서술은 반드시 위에 제시된 오행 분포와 십성에 근거해서만 쓰세요. 근거 없는 일반적 fortune-telling 문구를 지어내지 마세요.
3. 특정 사건("몇 살에 결혼한다", "언제 돈을 번다" 등)을 단정하지 마세요. 명리학 이론상의 '경향'으로만 서술하세요.
4. 미신적으로 겁을 주거나 불행을 단정하는 표현은 쓰지 마세요.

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
