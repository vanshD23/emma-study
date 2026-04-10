import { Hono } from "hono";
import { drizzle } from "drizzle-orm/d1";
import { env } from "cloudflare:workers";
import { notes, quizAttempts, flashcardDecks, flashcardProgress, exams, timetable } from "../database/schema";
import { eq, gte } from "drizzle-orm";

export const dashboardRoutes = new Hono();

dashboardRoutes.get("/stats", async (c) => {
  const db = drizzle(env.DB);

  const allNotes = await db.select().from(notes);
  const allAttempts = await db.select().from(quizAttempts);
  const allDecks = await db.select().from(flashcardDecks);
  const allProgress = await db.select().from(flashcardProgress);
  const allExams = await db.select().from(exams).orderBy(exams.examDate);
  const allTimetable = await db.select().from(timetable).orderBy(timetable.date);

  const now = Date.now();
  const upcomingExams = allExams.filter(e => e.examDate > now).slice(0, 3);

  const masteredCards = allProgress.filter(p => p.status === "got_it").length;
  const totalCards = allProgress.length;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const todaySessions = allTimetable.filter(t =>
    t.date >= todayStart.getTime() && t.date <= todayEnd.getTime()
  );

  return c.json({
    notesCount: allNotes.length,
    quizzesTaken: allAttempts.length,
    avgScore: allAttempts.length > 0
      ? Math.round(allAttempts.reduce((a, b) => a + (b.score / b.total) * 100, 0) / allAttempts.length)
      : 0,
    flashcardsMastered: masteredCards,
    flashcardsTotal: totalCards,
    upcomingExams,
    todaySessions,
    recentNotes: allNotes.slice(-3).reverse(),
  });
});
