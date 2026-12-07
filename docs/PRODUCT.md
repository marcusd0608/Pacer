# Pacer — Product Direction & Build Guide

> Read this fully before changing code. If a requested change conflicts with the Principles or Guardrails below, flag the conflict instead of silently implementing it.

## 1. Mission
A live classroom tool that helps students ask for help without social risk and helps teachers see understanding while there is still time to act. The goal is genuine learning and connection between teacher and students, NOT maximum screen time or maximum AI use.

Success = a teacher would be upset if it were taken away, and students can do more WITHOUT the AI afterward.

## 2. Problem
- Most lost students never say so. Raising a hand in a full room feels risky.
- Teachers often learn about confusion at the test, too late.
- One lesson moves at one pace: some fall behind, others get bored.

## 3. Principles (in priority order)
1. Learning over engagement. Never optimize for time-in-app.
2. Teacher stays central. The tool supports the teacher; it does not replace them.
3. Students do the thinking. AI hints, it does not do the work.
4. Low friction. Join in seconds, no install, minimal clicks during a live lesson.
5. Anonymous by default, private by design. Collect the least student data possible.
6. Human connection. Features should lead to more teacher-student interaction, not less.
7. Honest about uncertainty. No fake metrics, no claims we haven't tested.
8. Use few screen minutes. Students should look up at the teacher as much as down at the device.

## 4. Current State (be honest)
- Working prototype built at a hackathon. No users, no pilot, no proven learning outcomes.
- AI answers currently come from a demo mode with prewritten responses when no AI key is set. Real answer quality is UNVALIDATED.
- No privacy, security or accessibility review. FERPA/COPPA status unknown.
- Rooms use browser-held tokens and a public realtime channel. This is NOT safe for real students. Proper accounts and authorization are required before any real classroom use.
- Do not describe the product as secure, compliant or proven anywhere in UI or docs.

## 5. Stack
Next.js on Vercel, Supabase Realtime for live sync, AI API route with rate limits and input checks.

## 6. Core Features
### Student
- Follow the live board, or browse back at own pace.
- Snip: select any region of the board (typed or handwritten) and ask about it. AI receives the selection plus nearby lecture context.
- Tools: explain, graph, visualize (e.g. step-by-step balance scale), quiz me.
- Catch me up: short recap of what was missed.
- "I'm lost" button: anonymous signal to the teacher.
- Private notebook (typed or handwritten) next to the board.
### Teacher
- Live whiteboard: pen, text, equations, shapes, templates, slide/PDF upload, topics.
- Live insights: anonymous counts (connected, need help, questions), confusion over last 10 minutes, concepts needing attention.
- Privacy threshold: groups under 3 hidden by default, with a "small group" toggle for tutoring.
- Check-in questions with hidden answer key and auto-grading. Student AI is paused while a question is open.
- After class: one-click package (recap, key points, practice questions, catch-up note, private teacher note) and board archive.

## 7. AI Guardrails (non-negotiable)
Goal: students do not become dependent on the AI.
1. Attempt first: before explaining or solving, prompt the student for their own attempt or guess when feasible. Allow skipping, but log it.
2. Hint ladder: nudge, then hint, then worked step, then full solution last. Never jump to the full answer by default.
3. Teacher-set AI mode per lesson: Off / Hints only / Explain freely. Default is Hints only.
4. Pause during check-ins and any teacher-marked assessment (already built). Keep it enforced on the server, not just the UI.
5. Retrieval after help: after an explanation, offer a short "try one yourself" question before moving on.
6. Fade support: if a student repeatedly asks about the same concept, encourage asking the teacher or a peer instead of giving more help.
7. Stay grounded: answer using the selected board content and lecture context. If unsure or off-topic, say so. Never invent facts, steps or citations.
8. Show uncertainty: if the AI cannot read handwriting or the snip, say so and ask the student to clarify.
9. No grade-affecting use of AI output without teacher review.
10. Do not send student names or identifying info to the AI provider.
11. Keep outputs short and age-appropriate. Prefer a question back over a lecture.
12. Log (privately, minimally) whether sessions ended in a hint or a full answer, to measure dependence.

## 8. Teacher Insight Rules
- Signals are anonymous and aggregated. Never expose which individual student is lost.
- Show concepts, not people. "Many students are stuck on factoring" beats a name list.
- Insights must be actionable in seconds mid-lecture: at most one glanceable panel, no dashboards that require reading.
- Never push intrusive alerts that interrupt teaching. Use quiet, optional indicators.
- Show a teacher the pattern of heavy AI reliance (aggregate), as a teaching signal, not a student ranking.

## 9. Connection & Usability
- Join with a 6-digit code, works on a phone, tablet or laptop browser.
- Student UI should be glanceable and quick, so the student can look back up at the board or teacher.
- A teacher can run an entire lesson with the AI turned off and still get value (board, "lost" signal, check-ins).
- Features should create teacher-student moments, e.g. "3 students are stuck on step 2 — want to revisit?"
- Peer connection later: optional anonymous peer help, only if it can be done safely.
- Accessibility from the start: keyboard navigation, screen reader labels, sufficient contrast, scalable text, captions for any audio. Target WCAG 2.2 AA.

## 10. Security & Privacy Requirements (before any real student use)
- Real accounts for teachers; authenticated, authorized rooms (no public channels carrying student data).
- Server-side authorization on every read/write. Row-level security in Supabase.
- Rotate join codes, expire rooms, rate limit joins.
- Minimize data: no student PII required to join; anonymous student sessions by default.
- Data retention and deletion controls; teacher can delete a class.
- Review all third-party data flows, especially the AI provider (no training on data, a data processing agreement).
- Plan for FERPA, COPPA, and state student privacy laws (e.g. California). Treat as UNKNOWN until reviewed by a professional.
- Input validation, prompt-injection defenses, output filtering, abuse reporting.

## 11. Integrations (later, not now)
Google Classroom and Canvas (sign-in, rosters, grade passback). Build it as a layer alongside the LMS, not a replacement.

## 12. Non-Goals (for now)
- Replacing the LMS or gradebook.
- Replacing teachers or acting as an autonomous tutor.
- Maximizing session length or daily active time.
- Student-to-student chat or social features.
- Collecting student profiles or tracking individuals over time.
- Claims of learning gains without evidence.

## 13. Metrics That Matter
- Quiz scores WITHOUT the AI (primary).
- How often teachers act on a signal (changed pace, re-explained).
- Students asking more questions, via any channel.
- Share of AI sessions ending in a hint vs. full answer.
- Teacher time saved by the after-class package.
Do not treat time-in-app or message counts as success.

## 14. Immediate Build Priorities
1. Replace demo mode with a real AI model; evaluate answer quality on real math/science boards. Build a small test set with known-correct answers.
2. Implement the hint ladder, attempt-first prompt, and teacher AI modes.
3. Real accounts and authorized rooms; remove the public channel dependency.
4. Make the lost-signal to teacher-action loop excellent and quiet.
5. Accessibility pass.
6. Then prepare for a small, consented pilot in one real course.

## 15. Working Rules for the AI Coding Assistant
- Prefer small, reviewable changes; explain tradeoffs.
- Never add tracking, analytics on individual students, or data collection without being asked.
- Never weaken a guardrail in Section 7 or privacy rule in Section 10 to ship faster.
- If a feature increases AI dependence or screen time, propose a lower-dependence alternative.
- Write tests for guardrails (e.g. AI is blocked during an open check-in, small groups stay hidden).
- When unsure about product intent, ask rather than guess.

---

## 16. Status against this guide (kept up to date by whoever changes the code)

Last updated with the AI guardrail change. Anything not listed as done is not done.

| Guide item | Status | Where |
|---|---|---|
| 7.1 Attempt first | Done in the prompt: the first answer asks for an attempt (rung 1). A visible **Show me more** button (and skip phrases) moves up one rung, and each skip is written to the server usage log (no student identity). Depends on the model following the prompt, so it needs real-model evaluation. | `lib/aiPolicy.ts`, `components/AskPanel.tsx`, `app/api/ai/route.ts` |
| 7.2 Hint ladder | Done for text help in live rooms: nudge, hint, one step, then full help, by how many answers the student has already received (asking to skip moves one rung). Graph and visualize stop before the answer in hints-only mode. | `lib/aiPolicy.ts`, `lib/prompt.ts` |
| 7.3 Teacher AI mode | Done: "AI mode" button in the class menu (Hints only default / Explains freely) plus the existing Student AI on/paused switch for Off. The level is part of the teacher-signed room state, so the server uses it, not the request. | `components/Classroom.tsx`, `lib/aiPause.ts` |
| 7.4 Pause during check-ins, server-enforced | Done (pre-existing). | `app/api/ai/route.ts`, `lib/aiPause.ts` |
| 7.5 Retrieval after help | Done in prompt for help kinds ("try one yourself"). Not enforced in UI. | `lib/aiPolicy.ts` |
| 7.6 Fade support | Partly: the last ladder rung suggests asking the teacher or a classmate. No cross-session tracking of repeated concepts (and none planned, per non-goals). | `lib/aiPolicy.ts` |
| 7.7, 7.8, 7.11 Grounded, uncertain, short | In the system prompt. Unverified against a real model. | `lib/prompt.ts` |
| 7.9 No grade use without teacher review | Check-in grading is the teacher's own key, not AI. AI output is never used for grades. | |
| 7.10 No names to the AI | Requests carry no names. Covered by a test on the prompt text only; request fields are not otherwise audited. | `tests/ai-policy.test.mjs` |
| 7.12 Log hint vs full answer | Rung and skips go to the server usage log with no student identity. Teachers also see an aggregate line in Insights ("AI help given: N hints · M full explanations"), shown only when 3 or more students are involved, or in small-group mode. Counts only; no text and no names. | `app/api/ai/route.ts`, `components/Insights.tsx` |
| 10 Security & privacy | Not done. Browser-held teacher token, public realtime channel, no review. Do not use with real students. | |
| 14.1 Real AI + test set | Not done. Needs an API key and a set of boards with known answers. | |
| 14.5 Accessibility pass | Axe checks run in CI; a full WCAG 2.2 AA pass is not done. | `tests/e2e/a11y.mjs` |

The ladder applies in live rooms (teacher-set level, default hints) and in solo study of saved lessons (no teacher, so always hints first). In demo mode (no AI key) answers are prewritten and ignore the ladder, and the hint-versus-full count stays empty.

## 17. Open questions (answer before relying on the guardrails)
- Does the model actually refrain from solving at rungs 1 and 2, and read handwriting well enough to give a useful nudge? Needs a test set and a real-model run.
- Is a nudge-first Snip still too frustrating for a lost student, even with the **Show me more** button? Watch real students before tuning the rungs.
- Is the hint-versus-full count in Insights useful to teachers, or noise? Ask the pilot teacher.
- Pause/level signals live in the existing Supabase table. Until real accounts exist (section 10), a determined student could still forge client state; the signed signal limits this but does not remove it.
- Who is the first pilot teacher, and what does a consented pilot need legally?
