"use client";

import { useMemo, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import ReactMarkdown from "react-markdown";

interface SajuChatProps {
  date: string;
  time: string;
  name: string;
  gender: "male" | "female";
}

export default function SajuChat({ date, time, name, gender }: SajuChatProps) {
  const [input, setInput] = useState("");

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/saju/chat",
        body: { date, time, name, gender },
      }),
    [date, time, name, gender]
  );

  const { messages, sendMessage, status, error } = useChat({ transport });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || status !== "ready") return;
    sendMessage({ text });
    setInput("");
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-base font-semibold text-neutral-900">더 물어보기</h2>
        <p className="mt-1 text-xs text-neutral-400">위에서 계산된 사주 데이터에 근거해서만 답합니다.</p>
      </div>

      {messages.length > 0 && (
        <div className="flex flex-col gap-3">
          {messages.map((message) => (
            <div key={message.id} className={message.role === "user" ? "text-right" : "text-left"}>
              <div
                className={`inline-block max-w-[85%] rounded-2xl px-4 py-2 text-sm leading-relaxed ${
                  message.role === "user" ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-800"
                }`}
              >
                {message.parts.map((part, i) => {
                  if (part.type !== "text") return null;
                  return message.role === "user" ? (
                    <span key={i}>{part.text}</span>
                  ) : (
                    <div key={i} className="text-left [&_p]:m-0">
                      <ReactMarkdown>{part.text}</ReactMarkdown>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          {(status === "submitted" || status === "streaming") && status === "submitted" && (
            <div className="text-left text-sm text-neutral-400">답변 준비 중...</div>
          )}
        </div>
      )}

      {error && <p className="text-sm text-red-600">답변을 가져오지 못했어요. 다시 시도해주세요.</p>}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="예: 왜 재물운이 그렇게 나왔어요?"
          disabled={status !== "ready" && status !== "error"}
          className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-500 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={(status !== "ready" && status !== "error") || !input.trim()}
          className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-neutral-700 disabled:opacity-50"
        >
          보내기
        </button>
      </form>
    </div>
  );
}
