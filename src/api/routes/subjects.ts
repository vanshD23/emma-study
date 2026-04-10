import { Hono } from "hono";
import { drizzle } from "drizzle-orm/d1";
import { env } from "cloudflare:workers";
import { subjects } from "../database/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";

export const subjectsRoutes = new Hono();

subjectsRoutes.get("/", async (c) => {
  const db = drizzle(env.DB);
  const all = await db.select().from(subjects).orderBy(subjects.createdAt);
  return c.json(all);
});

subjectsRoutes.post("/", async (c) => {
  const db = drizzle(env.DB);
  const body = await c.req.json();
  const id = nanoid();
  await db.insert(subjects).values({
    id,
    name: body.name,
    colorTag: body.colorTag || "rose",
    createdAt: Date.now(),
  });
  return c.json({ id });
});

subjectsRoutes.delete("/:id", async (c) => {
  const db = drizzle(env.DB);
  await db.delete(subjects).where(eq(subjects.id, c.req.param("id")));
  return c.json({ ok: true });
});
