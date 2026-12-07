import type { AIKind } from "./types";

/**
 * Teacher-set AI level for a live room (docs/PRODUCT.md, section 7). "Off" is the existing pause (`aiPaused`); these are
 * the two levels while AI is on. Hints only is the default so students do the thinking.
 */
export type AiLevel = "hints" | "free";
export const DEFAULT_AI_LEVEL: AiLevel = "hints";
export type AiPolicy = { level: AiLevel; /** Hint ladder rung: 0 nudge, 1 hint, 2 one worked step, 3 full explanation. */ step: 0 | 1 | 2 | 3 };

/** Kinds where the student is asking to understand or solve something. Summaries, quizzes and teacher tools are left alone. */
const HELP_KINDS: AIKind[] = ["explain", "why", "simplify", "example", "snip", "followup", "another", "deeper"];
/** Kinds that draw a solution (the crossing point, the balance steps). */
const SOLUTION_KINDS: AIKind[] = ["graph", "visual"];

export const isHelpKind = (kind: AIKind) => HELP_KINDS.includes(kind);
export const isSolutionKind = (kind: AIKind) => SOLUTION_KINDS.includes(kind);

const SKIP = /\b(skip|show me more|just tell me|just show me|show me the answer|give me the answer|i give up|i don't know|idk)\b/i;
/** The student asked to move on without trying (the "Show me more" button, or similar words). */
export const isSkip = (question?: string) => !!question && SKIP.test(question);

/** Where the student is on the hint ladder: each answer already given moves them one rung; asking to skip moves one more. */
export function ladderStep(history: { role: string }[] | undefined, question?: string): AiPolicy["step"] {
  const given = (history ?? []).filter((h) => h.role === "assistant").length;
  const bump = isSkip(question) ? 1 : 0;
  return Math.min(3, given + bump) as AiPolicy["step"];
}

export function parseAiSignal(body: string): { paused: boolean; ts: number; level: AiLevel } | undefined {
  try {
    const s = JSON.parse(body) as { paused?: unknown; ts?: unknown; level?: unknown };
    if (typeof s.ts !== "number") return undefined;
    return { paused: s.paused === true, ts: s.ts, level: s.level === "free" ? "free" : DEFAULT_AI_LEVEL };
  } catch { return undefined; }
}

const RUNG = [
  "Hint-only mode, rung 1 (nudge). Do NOT explain or solve. Ask the student to try first: what do they think the first step is, or what does the selected content remind them of. If their question already shows an attempt, respond to that attempt with one nudge. At most 2 short sentences.",
  "Hint-only mode, rung 2 (hint). Give one concrete hint that points at the next idea. Do NOT give the answer or the full solution. At most 3 short sentences.",
  "Hint-only mode, rung 3 (one step). Show only the single next step, then ask the student to do the step after it. Do NOT finish the solution.",
  "Hint-only mode, rung 4 (full help). The student has asked several times, so you may now explain or solve it, briefly. Then give one similar question for them to try, and suggest asking the teacher or a classmate if it still isn't clear.",
];

/** The extra instruction for a request, or undefined when none applies. */
export function policyInstruction(kind: AIKind, policy?: AiPolicy): string | undefined {
  if (!policy || !isHelpKind(kind)) return undefined;
  if (policy.level === "free") return "After explaining, end with one short question the student can try themselves.";
  return RUNG[policy.step];
}

/** For tools that draw a worked solution: in hints-only mode, stop before the answer. */
export function solutionGuard(kind: AIKind, policy?: AiPolicy): string | undefined {
  if (!policy || policy.level !== "hints" || !isSolutionKind(kind)) return undefined;
  return kind === "graph"
    ? "Hints-only mode: plot the series, but leave out any label or note that states the solution value. In the note, ask the student where the lines meet."
    : "Hints-only mode: show only the first two steps. Do not reach the final answer; the last caption should ask the student what to do next.";
}
