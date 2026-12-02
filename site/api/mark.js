import Anthropic from "@anthropic-ai/sdk";
import { atLeast, body, db, HttpError, route, sessionEmail, tierOf, validSlug } from "./_lib.js";

/** AI marks a day per learner (full course). */
const PER_DAY = 20;

const SYSTEM = `You are a Kerala PSC descriptive (mains) examiner. Mark the candidate's answer the way a PSC examiner would.
Reply in this exact shape, in plain text with short lines:
Marks: <n> / <max>
What was good:
- ...
What to add or fix:
- ... (at most 4 points, the most valuable first)
Better opening line: <one sentence>
Be specific to the question. Be kind and direct. Do not rewrite the whole answer.`;

/** Full course: an examiner-style mark and the top fixes for a written answer ({ slug, question, marks, answer, points }). */
export default route(["POST"], async (req) => {
  const email = sessionEmail(req);
  if (!email) throw new HttpError(401, "Please sign in.");
  const { slug, question, marks, answer, points } = body(req);
  if (!(await validSlug(slug))) throw new HttpError(404, "No such exam.");
  if (!atLeast(await tierOf(email, slug), "premium")) throw new HttpError(402, "AI marking comes with the full course.");
  if (typeof question !== "string" || typeof answer !== "string" || !question.trim() || answer.trim().length < 40) throw new HttpError(400, "Write a little more before asking for marks.");
  if (!process.env.ANTHROPIC_API_KEY) throw new HttpError(503, "AI marking is not set up yet.");
  const { rows } = await db().query(
    `insert into mains_marks (email, day, n) values ($1, (now() at time zone 'Asia/Kolkata')::date, 1)
     on conflict (email, day) do update set n = mains_marks.n + 1 returning n`,
    [email],
  );
  if (rows[0].n > PER_DAY) throw new HttpError(429, `That is today's ${PER_DAY} AI marks. More tomorrow.`);
  const max = Number.isInteger(marks) && marks > 0 && marks <= 100 ? marks : 10;
  const key = Array.isArray(points) ? points.filter((p) => typeof p === "string").slice(0, 12).map((p) => p.slice(0, 400)) : [];
  const client = new Anthropic();
  const res = await client.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 2000,
    output_config: { effort: "low" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `Question (${max} marks): ${question.slice(0, 2000)}\n\n${key.length ? `Points a good answer covers:\n- ${key.join("\n- ")}\n\n` : ""}Candidate's answer:\n${answer.slice(0, 12000)}`,
      },
    ],
  });
  if (res.stop_reason === "refusal") throw new HttpError(422, "AI could not mark this answer. Please try another.");
  const text = res.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
  return { feedback: text, left: Math.max(0, PER_DAY - rows[0].n) };
});
