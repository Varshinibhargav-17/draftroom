"use client";

import { useState, type FormEvent } from "react";
import type { AgentAnswer, AgentInputRequest } from "@fal-ai/client";
import { answerMatchesInput, validAnswer } from "@/lib/agent/answers";

type Props = { input: AgentInputRequest; disabled: boolean; onAnswer: (answer: AgentAnswer) => void };
const buttonClass = "rounded-lg bg-[#243d35] px-4 py-2 text-xs font-medium text-white hover:bg-[#345648] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243d35]";

export function PendingInput({ input, disabled, onAnswer }: Props) {
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [text, setText] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (input.kind !== "clarification") return;
    const answer: AgentAnswer = { kind: "answers", answers: input.questions.map((question) => ({ question_id: question.id, selected_option_ids: selected[question.id] ?? [], ...(question.allow_text && text[question.id]?.trim() ? { text: text[question.id].trim() } : {}) })) };
    if (!validAnswer(answer) || !answerMatchesInput(input, answer)) { setError("Please answer every question with a valid choice or text."); return; }
    setError(""); onAnswer(answer);
  }
  if (input.kind === "approval") return <div className="mt-4 rounded-xl border border-[#e3e5de] p-4"><p className="text-sm leading-6 text-[#566359]">{input.prompt}</p><p className="mt-2 text-xs text-[#737d73]">Review this request before deciding. Approval may permit a paid operation.</p><div className="mt-4 flex flex-wrap gap-2">{input.accepted_answers.includes("approve") && <button className={buttonClass} type="button" disabled={disabled} onClick={() => onAnswer({ kind: "approval", decision: "approve" })}>Approve</button>}{input.accepted_answers.includes("reject") && <button className="rounded-lg border border-[#cfd8ce] px-4 py-2 text-xs font-medium text-[#365749] hover:bg-[#f3f6f1] disabled:opacity-50" type="button" disabled={disabled} onClick={() => onAnswer({ kind: "approval", decision: "reject" })}>Reject</button>}</div></div>;
  return <form onSubmit={submit} className="mt-4 space-y-4 rounded-xl border border-[#e3e5de] p-4"><p className="text-sm leading-6 text-[#566359]">{input.prompt}</p>{input.questions.map((question) => <fieldset key={question.id} disabled={disabled} className="space-y-2"><legend className="mb-2 text-sm font-medium text-[#34483a]">{question.text}</legend>{question.options.map((option) => <label key={option.id} className="flex items-start gap-2 text-sm text-[#566359]"><input type={question.multiple ? "checkbox" : "radio"} name={`${input.id}-${question.id}`} value={option.id} checked={(selected[question.id] ?? []).includes(option.id)} onChange={(event) => setSelected((current) => ({ ...current, [question.id]: question.multiple ? event.target.checked ? [...(current[question.id] ?? []), option.id] : (current[question.id] ?? []).filter((id) => id !== option.id) : [option.id] }))} className="mt-1 accent-[#243d35]" /><span>{option.label}{option.description && <span className="block text-xs text-[#7a8279]">{option.description}</span>}</span></label>)}{question.allow_text && <label className="block text-xs text-[#737d73]">Your answer<input type="text" maxLength={2000} value={text[question.id] ?? ""} onChange={(event) => setText((current) => ({ ...current, [question.id]: event.target.value }))} className="mt-1 block w-full rounded-lg border border-[#dfe3db] bg-white px-3 py-2 text-sm text-[#27342b]" /></label>}</fieldset>)}{error && <p role="alert" className="text-xs text-[#95604f]">{error}</p>}<button type="submit" disabled={disabled} className={buttonClass}>Send answers</button></form>;
}
