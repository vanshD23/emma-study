import { Hono } from "hono";
import { drizzle } from "drizzle-orm/d1";
import { env } from "cloudflare:workers";
import { quizzes, quizAttempts, notes } from "../database/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getAI } from "../lib/ai";
import { generateText } from "ai";
import { parseAIJson } from "../lib/parse-json";

export const quizzesRoutes = new Hono();

quizzesRoutes.get("/", async (c) => {
  const db = drizzle(env.DB);
  const all = await db.select().from(quizzes).orderBy(quizzes.createdAt);
  return c.json(all);
});

quizzesRoutes.get("/:id", async (c) => {
  const db = drizzle(env.DB);
  const quiz = await db.select().from(quizzes).where(eq(quizzes.id, c.req.param("id")));
  if (!quiz[0]) return c.json({ error: "Not found" }, 404);
  return c.json(quiz[0]);
});

quizzesRoutes.post("/generate/:noteId", async (c) => {
  const db = drizzle(env.DB);
  const note = await db.select().from(notes).where(eq(notes.id, c.req.param("noteId")));
  if (!note[0]) return c.json({ error: "Note not found" }, 404);
  if (!note[0].extractedText || note[0].extractedText.length < 30) {
    return c.json({ error: "Note has no content. Please add text to the note first." }, 400);
  }

  const openai = getAI();
  const result = await generateText({
    model: openai.chat("anthropic/claude-haiku-4.5"),
    messages: [{
      role: "user",
      content: `You are a CS professor. Based on these study notes, generate exactly 10 multiple choice questions.

Return ONLY a valid JSON array, no other text:
[
  {
    "question": "Question text?",
    "options": ["A) option1", "B) option2", "C) option3", "D) option4"],
    "correct": 0,
    "explanation": "Brief explanation"
  }
]

The "correct" field is 0-indexed (0=A, 1=B, 2=C, 3=D).

Notes:
${note[0].extractedText.slice(0, 4000)}`,
    }],
    maxTokens: 3000,
  });

  let questions;
  try {
    questions = parseAIJson(result.text);
    if (!Array.isArray(questions)) throw new Error("Not an array");
  } catch (e) {
    return c.json({ error: "AI returned unexpected format. Please try again.", detail: String(e) }, 500);
  }

  const id = nanoid();
  await db.insert(quizzes).values({
    id,
    noteId: note[0].id,
    title: `Quiz: ${note[0].filename.replace(/\.[^.]+$/, "")}`,
    questionsJson: JSON.stringify(questions),
    createdAt: Date.now(),
  });

  return c.json({ id, questions });
});

quizzesRoutes.post("/:id/attempt", async (c) => {
  const db = drizzle(env.DB);
  const body = await c.req.json();
  const id = nanoid();
  await db.insert(quizAttempts).values({
    id,
    quizId: c.req.param("id"),
    score: body.score,
    total: body.total,
    answersJson: JSON.stringify(body.answers),
    takenAt: Date.now(),
  });
  return c.json({ id });
});

quizzesRoutes.get("/:id/attempts", async (c) => {
  const db = drizzle(env.DB);
  const attempts = await db.select().from(quizAttempts).where(eq(quizAttempts.quizId, c.req.param("id")));
  return c.json(attempts);
});
