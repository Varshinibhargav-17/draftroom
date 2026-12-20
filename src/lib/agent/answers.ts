import type { AgentAnswer, AgentInputRequest } from "@fal-ai/client";

export function validAnswer(answer: unknown): answer is AgentAnswer {
  if (!answer || typeof answer !== "object") return false;
  const value = answer as Record<string, unknown>;
  if (value.kind === "approval") return value.decision === "approve" || value.decision === "reject";
  if (value.kind !== "answers" || !Array.isArray(value.answers) || value.answers.length < 1 || value.answers.length > 20) return false;
  const ids = new Set<string>();
  return value.answers.every((item: unknown) => {
    if (!item || typeof item !== "object") return false;
    const entry = item as Record<string, unknown>;
    if (typeof entry.question_id !== "string" || !entry.question_id || ids.has(entry.question_id)) return false;
    ids.add(entry.question_id);
    if (!Array.isArray(entry.selected_option_ids) || entry.selected_option_ids.length > 20 || !entry.selected_option_ids.every((id: unknown) => typeof id === "string" && id.length > 0) || new Set(entry.selected_option_ids).size !== entry.selected_option_ids.length) return false;
    if (entry.text !== undefined && (typeof entry.text !== "string" || entry.text.length > 2000)) return false;
    return entry.selected_option_ids.length > 0 || (typeof entry.text === "string" && !!entry.text.trim());
  });
}

export function answerMatchesInput(input: AgentInputRequest, answer: AgentAnswer): boolean {
  if (input.status !== "pending") return false;
  if (input.kind === "approval") return answer.kind === "approval" && input.accepted_answers.includes(answer.decision);
  if (answer.kind !== "answers" || answer.answers.length !== input.questions.length) return false;
  return input.questions.every((question) => {
    const item = answer.answers.find((entry) => entry.question_id === question.id);
    return !!item && (question.multiple || item.selected_option_ids.length <= 1) && item.selected_option_ids.every((id) => question.options.some((option) => option.id === id)) && (question.allow_text || item.text === undefined);
  });
}
