"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { calculateSaju, SajuResult } from "@/lib/saju/calculate";
import { BRANCH_ANIMAL, BRANCH_ELEMENT, Pillar, STEM_ELEMENT } from "@/lib/saju/constants";
import { getTenGod } from "@/lib/saju/tenGods";
import SajuChat from "./SajuChat";
import SajuDetails from "./SajuDetails";

const PILLAR_LABELS: { key: keyof Pick<SajuResult, "year" | "month" | "day" | "hour">; label: string }[] = [
  { key: "year", label: "년주" },
  { key: "month", label: "월주" },
  { key: "day", label: "일주" },
  { key: "hour", label: "시주" },
];

function PillarCard({ label, pillar, dayStem }: { label: string; pillar: Pillar; dayStem: Pillar["stem"] }) {
  const isDayPillar = label === "일주";
  return (
    <div className="flex flex-col items-center gap-1 rounded-xl border border-neutral-200 bg-white px-3 py-4 shadow-sm">
      <span className="text-xs text-neutral-500">{label}</span>
      <span className="text-2xl font-semibold tracking-wide">
        {pillar.stem}
        {pillar.branch}
      </span>
      <span className="text-xs text-neutral-500">
        {STEM_ELEMENT[pillar.stem]}·{BRANCH_ELEMENT[pillar.branch]}
      </span>
      <span className="text-xs text-neutral-400">{BRANCH_ANIMAL[pillar.branch]}</span>
      <span className="mt-1 rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] text-neutral-600">
        {isDayPillar ? "일간(기준)" : getTenGod(dayStem, pillar.stem)}
      </span>
    </div>
  );
}

export default function SajuForm() {
  const [name, setName] = useState("");
  const [gender, setGender] = useState<"male" | "female">("female");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("12:00");

  const [saju, setSaju] = useState<SajuResult | null>(null);
  const [interpretation, setInterpretation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ date: string; time: string; name: string; gender: "male" | "female" } | null>(
    null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!date || !time) {
      setError("생년월일과 태어난 시간을 입력해주세요.");
      return;
    }

    const result = calculateSaju({ date, time });
    setSaju(result);
    setInterpretation("");
    setSubmitted({ date, time, name, gender });
    setLoading(true);

    try {
      const res = await fetch("/api/saju", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, time, name, gender }),
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: "요청에 실패했습니다." }));
        throw new Error(err.error ?? "요청에 실패했습니다.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setInterpretation(acc);
      }

      if (!acc.trim()) {
        setError("AI 해석을 가져오지 못했어요. 잠시 후 다시 시도해주세요.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <header className="text-center">
        <h1 className="text-3xl font-bold">사주풀이</h1>
        <p className="mt-2 text-sm text-neutral-500">생년월일시(양력, 한국시간)를 입력하면 사주팔자와 AI 해석을 볼 수 있어요.</p>
        <p className="mt-1 text-xs text-neutral-400">절기(만세력) 기준으로 년·월주를 계산하고, 서울 기준 진태양시 보정(약 -32분)을 시·일주에 반영합니다.</p>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-1">
          <label htmlFor="name" className="text-sm font-medium text-neutral-700">
            이름 (선택)
          </label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="홍길동"
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-500"
          />
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium text-neutral-700">성별</span>
          <div className="flex gap-2">
            {(["female", "male"] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`flex-1 rounded-lg border px-3 py-2 text-sm transition ${
                  gender === g ? "border-neutral-800 bg-neutral-800 text-white" : "border-neutral-300 text-neutral-600"
                }`}
              >
                {g === "female" ? "여성" : "남성"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="date" className="text-sm font-medium text-neutral-700">
              생년월일 (양력)
            </label>
            <input
              id="date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-500"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="time" className="text-sm font-medium text-neutral-700">
              태어난 시간
            </label>
            <input
              id="time"
              type="time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-2 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-700 disabled:opacity-50"
        >
          {loading ? "풀이 중..." : "사주 보기"}
        </button>

        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>

      {saju && (
        <section className="flex flex-col gap-4">
          <div className="grid grid-cols-4 gap-3">
            {PILLAR_LABELS.map(({ key, label }) => (
              <PillarCard key={key} label={label} pillar={saju[key]} dayStem={saju.day.stem} />
            ))}
          </div>

          {submitted && (
            <SajuDetails saju={saju} date={submitted.date} time={submitted.time} gender={submitted.gender} />
          )}

          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            {interpretation ? (
              <div className="flex flex-col gap-3 text-sm leading-relaxed text-neutral-800">
                <ReactMarkdown
                  components={{
                    h1: ({ children }) => <h2 className="text-lg font-bold text-neutral-900">{children}</h2>,
                    h2: ({ children }) => <h3 className="mt-2 text-base font-semibold text-neutral-900">{children}</h3>,
                    p: ({ children }) => <p>{children}</p>,
                    ul: ({ children }) => <ul className="list-disc pl-5">{children}</ul>,
                    strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                  }}
                >
                  {interpretation}
                </ReactMarkdown>
              </div>
            ) : (
              <p className="text-sm text-neutral-400">{loading ? "AI가 사주를 풀이하고 있어요..." : ""}</p>
            )}
          </div>

          {submitted && !loading && interpretation && (
            <SajuChat
              key={`${submitted.date}-${submitted.time}-${submitted.name}-${submitted.gender}`}
              date={submitted.date}
              time={submitted.time}
              name={submitted.name}
              gender={submitted.gender}
            />
          )}
        </section>
      )}
    </div>
  );
}
