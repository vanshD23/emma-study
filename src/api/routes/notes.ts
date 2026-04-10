import { Hono } from "hono";
import { drizzle } from "drizzle-orm/d1";
import { env } from "cloudflare:workers";
import { notes } from "../database/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";

export const notesRoutes = new Hono();

const FILE_PROCESSOR_URL = "http://localhost:3017/extract";

/**
 * Call the local file-processor service to extract text from uploaded files.
 * Falls back gracefully if the service is down.
 */
async function extractTextFromFile(file: File): Promise<string> {
  try {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(FILE_PROCESSOR_URL, { method: "POST", body: fd });
    if (!res.ok) return "";
    const data = await res.json() as any;
    return data.text || "";
  } catch {
    return "";
  }
}

notesRoutes.get("/", async (c) => {
  const db = drizzle(env.DB);
  const all = await db.select().from(notes).orderBy(notes.createdAt);
  return c.json(all);
});

notesRoutes.get("/:id", async (c) => {
  const db = drizzle(env.DB);
  const note = await db.select().from(notes).where(eq(notes.id, c.req.param("id")));
  if (!note[0]) return c.json({ error: "Not found" }, 404);
  return c.json(note[0]);
});

notesRoutes.post("/upload", async (c) => {
  const db = drizzle(env.DB);
  const formData = await c.req.formData();
  const file = formData.get("file") as File;
  const subjectId = formData.get("subjectId") as string;

  if (!file) return c.json({ error: "No file" }, 400);

  let extractedText = await extractTextFromFile(file);

  if (!extractedText || extractedText.trim().length < 20) {
    extractedText = `[Text extraction failed for "${file.name}". Click the Edit button below to paste your notes manually — then all AI features will work.]`;
  }

  const id = nanoid();
  await db.insert(notes).values({
    id,
    subjectId: subjectId || null,
    filename: file.name,
    fileType: file.type || "text/plain",
    extractedText: extractedText.trim(),
    createdAt: Date.now(),
  });

  return c.json({ id, filename: file.name, preview: extractedText.slice(0, 300) });
});

notesRoutes.delete("/:id", async (c) => {
  const db = drizzle(env.DB);
  await db.delete(notes).where(eq(notes.id, c.req.param("id")));
  return c.json({ ok: true });
});

notesRoutes.patch("/:id", async (c) => {
  const db = drizzle(env.DB);
  const body = await c.req.json();
  await db.update(notes)
    .set({ extractedText: body.extractedText })
    .where(eq(notes.id, c.req.param("id")));
  return c.json({ ok: true });
});

// Re-extract text from a new file upload for an existing note
notesRoutes.post("/:id/reextract", async (c) => {
  const db = drizzle(env.DB);
  const note = await db.select().from(notes).where(eq(notes.id, c.req.param("id")));
  if (!note[0]) return c.json({ error: "Note not found" }, 404);

  const formData = await c.req.formData();
  const file = formData.get("file") as File;
  if (!file) return c.json({ error: "No file" }, 400);

  let extractedText = await extractTextFromFile(file);

  if (!extractedText || extractedText.trim().length < 20) {
    extractedText = `[Text extraction failed for "${file.name}". Click the Edit button to paste your notes manually.]`;
  }

  await db.update(notes)
    .set({ extractedText: extractedText.trim(), filename: file.name })
    .where(eq(notes.id, c.req.param("id")));

  return c.json({ ok: true, preview: extractedText.slice(0, 300) });
});
