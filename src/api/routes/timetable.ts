import { Hono } from "hono";
import { drizzle } from "drizzle-orm/d1";
import { env } from "cloudflare:workers";
import { timetable, exams, subjects, notes } from "../database/schema";
import { eq, gte } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getAI } from "../lib/ai";
import { generateText } from "ai";
import { parseAIJson } from "../lib/parse-json";

export const timetableRoutes = new Hono();

timetableRoutes.get("/", async (c) => {
  const db = drizzle(env.DB);
  const all = await db.select().from(timetable).orderBy(timetable.date);
  return c.json(all);
});

timetableRoutes.post("/generate", async (c) => {
  const db = drizzle(env.DB);

  const allExams = await db.select().from(exams).orderBy(exams.examDate);
  const allSubjects = await db.select().from(subjects);
  const allNotes = await db.select().from(notes);

  if (allExams.length === 0) {
    return c.json({ error: "No exams added yet. Add exams first." }, 400);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const examInfo = allExams.map(e => {
    const sub = allSubjects.find(s => s.id === e.subjectId);
    const notesCount = allNotes.filter(n => n.subjectId === e.subjectId).length;
    return `- ${e.examName} (Subject: ${sub?.name || "General"}): date ${new Date(e.examDate).toISOString().split("T")[0]}, ${notesCount} notes`;
  }).join("\n");

  const subjectNames = allSubjects.map(s => s.name).join(", ");

  const openai = getAI();
  const result = await generateText({
    model: openai.chat("anthropic/claude-haiku-4.5"),
    messages: [{
      role: "user",
      content: `Create a day-by-day study schedule for a CS student.

Today: ${today.toISOString().split("T")[0]}
Subjects: ${subjectNames || "General CS"}

Exams:
${examInfo}

Rules:
- Max 3 sessions per day, each 45-90 mins
- Prioritize subjects with sooner exams
- Add revision sessions 2-3 days before each exam
- Sundays: max 1 light session
- Generate sessions from today until the last exam date

Return ONLY a valid JSON array, no other text:
[
  {
    "date": "YYYY-MM-DD",
    "subjectName": "exact subject name from the list above",
    "topic": "specific topic to study",
    "durationMins": 60
  }
]`,
    }],
    maxTokens: 4000,
  });

  let sessions;
  try {
    sessions = parseAIJson(result.text);
    if (!Array.isArray(sessions)) throw new Error("Not an array");
  } catch (e) {
    return c.json({ error: "Failed to parse AI timetable. Please try again." }, 500);
  }

  // Clear existing future timetable
  const existing = await db.select().from(timetable).where(gte(timetable.date, today.getTime()));
  for (const row of existing) {
    await db.delete(timetable).where(eq(timetable.id, row.id));
  }

  // Insert new sessions
  for (const session of sessions) {
    const sub = allSubjects.find(s =>
      s.name.toLowerCase().trim() === (session.subjectName || "").toLowerCase().trim()
    );
    const dateTs = new Date(session.date + "T00:00:00").getTime();
    if (isNaN(dateTs) || !session.topic) continue;

    await db.insert(timetable).values({
      id: nanoid(),
      date: dateTs,
      subjectId: sub?.id || null,
      topic: session.topic,
      durationMins: session.durationMins || 60,
      isDone: false,
      createdAt: Date.now(),
    });
  }

  const newTimetable = await db.select().from(timetable).orderBy(timetable.date);
  return c.json(newTimetable);
});

timetableRoutes.patch("/:id/done", async (c) => {
  const db = drizzle(env.DB);
  const body = await c.req.json();
  await db.update(timetable).set({ isDone: body.isDone }).where(eq(timetable.id, c.req.param("id")));
  return c.json({ ok: true });
});

timetableRoutes.delete("/:id", async (c) => {
  const db = drizzle(env.DB);
  await db.delete(timetable).where(eq(timetable.id, c.req.param("id")));
  return c.json({ ok: true });
});
