"use client";

import { SajuResult } from "@/lib/saju/calculate";
import { pillarLabel } from "@/lib/saju/constants";
import { calculateGreatLuck } from "@/lib/saju/greatLuck";
import { calculateSinsal } from "@/lib/saju/sinsal";
import { calculateStrength } from "@/lib/saju/strength";
import { suggestYongsin } from "@/lib/saju/yongsin";
import { getYearFortune } from "@/lib/saju/cycleLuck";

interface SajuDetailsProps {
  saju: SajuResult;
  date: string;
  time: string;
  gender: "male" | "female";
}

export default function SajuDetails({ saju, date, time, gender }: SajuDetailsProps) {
  const strength = calculateStrength(saju);
  const yongsin = suggestYongsin(saju, strength);
  const sinsalList = calculateSinsal(saju);
  const greatLuck = calculateGreatLuck({ date, time }, gender);

  const birthYear = Number(date.slice(0, 4));
  const currentAge = new Date().getFullYear() - birthYear + 1;
  const currentPeriod = greatLuck.periods.find((p) => currentAge >= p.startAge && currentAge <= p.endAge);
  const thisYear = new Date().getFullYear();
  const yearFortune = getYearFortune(thisYear);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-neutral-900">신강 / 신약</h3>
          <p className="mt-1 text-xs text-neutral-400">일간(나 자신)의 기운이 강한지 약한지를 보는 간이 지표예요.</p>
          <div className="mt-3 flex items-center gap-3">
            <span className="text-lg font-bold text-neutral-900">{strength.verdict}</span>
            <div className="h-2 flex-1 rounded-full bg-neutral-100">
              <div
                className="h-2 rounded-full bg-neutral-800"
                style={{ width: `${strength.index}%` }}
              />
            </div>
            <span className="text-xs text-neutral-500">{strength.index}/100</span>
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-neutral-900">용신 후보</h3>
          <p className="mt-1 text-xs text-neutral-400">부족한 기운을 채워 균형을 잡아주는 오행 후보예요 (참고용).</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {yongsin.candidates.length > 0 ? (
              yongsin.candidates.map((el) => (
                <span key={el} className="rounded-full bg-neutral-800 px-3 py-1 text-xs font-medium text-white">
                  {el}
                </span>
              ))
            ) : (
              <span className="text-xs text-neutral-400">뚜렷한 후보 없음 (오행이 비교적 균형적)</span>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-neutral-900">신살 · 길성</h3>
        <p className="mt-1 text-xs text-neutral-400">사주에 나타나는 특징적인 기운의 별칭이에요.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {sinsalList.length > 0 ? (
            sinsalList.map((s, i) => (
              <span
                key={i}
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  s.type === "길성" ? "bg-amber-100 text-amber-800" : "bg-neutral-100 text-neutral-700"
                }`}
                title={s.description}
              >
                {s.name}
              </span>
            ))
          ) : (
            <span className="text-xs text-neutral-400">해당하는 신살 없음</span>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-neutral-900">대운의 흐름</h3>
        <p className="mt-1 text-xs text-neutral-400">
          10년 단위로 바뀌는 큰 흐름이에요. {greatLuck.forward ? "순행" : "역행"} · 만 {greatLuck.startAgeDescription}부터 시작
        </p>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {greatLuck.periods.map((p, i) => {
            const isCurrent = currentPeriod && p.startAge === currentPeriod.startAge;
            return (
              <div
                key={i}
                className={`flex min-w-[72px] flex-col items-center rounded-xl border px-2 py-2 ${
                  isCurrent ? "border-neutral-800 bg-neutral-800 text-white" : "border-neutral-200"
                }`}
              >
                <span className="text-[10px] opacity-70">
                  {p.startAge}-{p.endAge}세
                </span>
                <span className="text-sm font-semibold">{pillarLabel(p.pillar)}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-neutral-900">{thisYear}년 세운</h3>
        <p className="mt-2 text-lg font-bold text-neutral-900">{pillarLabel(yearFortune.pillar)}</p>
        <p className="mt-1 text-xs text-neutral-400">{yearFortune.note}</p>
      </div>
    </div>
  );
}
