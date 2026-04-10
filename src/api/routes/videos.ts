import { Hono } from "hono";
import { drizzle } from "drizzle-orm/d1";
import { env } from "cloudflare:workers";
import { videoExplanations, notes } from "../database/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getAI } from "../lib/ai";
import { generateText } from "ai";
import { parseAIJson } from "../lib/parse-json";

export const videosRoutes = new Hono();

videosRoutes.get("/", async (c) => {
  const db = drizzle(env.DB);
  const all = await db.select().from(videoExplanations).orderBy(videoExplanations.createdAt);
  return c.json(all);
});

videosRoutes.get("/:id", async (c) => {
  const db = drizzle(env.DB);
  const video = await db.select().from(videoExplanations).where(eq(videoExplanations.id, c.req.param("id")));
  if (!video[0]) return c.json({ error: "Not found" }, 404);
  return c.json(video[0]);
});

videosRoutes.post("/generate/:noteId", async (c) => {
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
      content: `Create a structured video-style lesson from these CS study notes.

Return ONLY a valid JSON object, no other text:
{
  "title": "Lesson title",
  "duration": "~5 min",
  "slides": [
    {
      "type": "intro",
      "heading": "Topic Title",
      "bullets": ["Key point 1", "Key point 2"],
      "narration": "What you would say in the video (2-3 sentences)"
    },
    {
      "type": "concept",
      "heading": "Concept Name",
      "bullets": ["Explanation 1", "Explanation 2", "Example: ..."],
      "narration": "Explanation narration"
    },
    {
      "type": "summary",
      "heading": "Key Takeaways",
      "bullets": ["Point 1", "Point 2", "Point 3"],
      "narration": "Wrap-up message"
    }
  ]
}

Create 5-8 slides. Slide types: intro, concept, example, diagram, summary.

Notes:
${note[0].extractedText.slice(0, 4000)}`,
    }],
    maxTokens: 3000,
  });

  let script;
  try {
    script = parseAIJson(result.text);
    if (!script.slides) throw new Error("Missing slides");
  } catch (e) {
    return c.json({ error: "AI returned unexpected format. Please try again.", detail: String(e) }, 500);
  }

  const id = nanoid();
  await db.insert(videoExplanations).values({
    id,
    noteId: note[0].id,
    title: script.title || `Video: ${note[0].filename}`,
    scriptJson: JSON.stringify(script),
    createdAt: Date.now(),
  });

  return c.json({ id, script });
});
