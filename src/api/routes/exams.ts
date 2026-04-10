import { Hono } from "hono";
import { drizzle } from "drizzle-orm/d1";
import { env } from "cloudflare:workers";
import { exams } from "../database/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";

export const examsRoutes = new Hono();

examsRoutes.get("/", async (c) => {
  const db = drizzle(env.DB);
  const all = await db.select().from(exams).orderBy(exams.examDate);
  return c.json(all);
});

examsRoutes.post("/", async (c) => {
  const db = drizzle(env.DB);
  const body = await c.req.json();
  const id = nanoid();
  await db.insert(exams).values({
    id,
    subjectId: body.subjectId || null,
    examName: body.examName,
    examDate: body.examDate,
    createdAt: Date.now(),
  });
  return c.json({ id });
});

examsRoutes.delete("/:id", async (c) => {
  const db = drizzle(env.DB);
  await db.delete(exams).where(eq(exams.id, c.req.param("id")));
  return c.json({ ok: true });
});
