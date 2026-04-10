import { Hono } from "hono";
import { drizzle } from "drizzle-orm/d1";
import { env } from "cloudflare:workers";
import { flashcardDecks, flashcardProgress, notes } from "../database/schema";
import { eq, and } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getAI } from "../lib/ai";
import { generateText } from "ai";
import { parseAIJson } from "../lib/parse-json";

export const flashcardsRoutes = new Hono();

flashcardsRoutes.get("/", async (c) => {
  const db = drizzle(env.DB);
  const all = await db.select().from(flashcardDecks).orderBy(flashcardDecks.createdAt);
  return c.json(all);
});

flashcardsRoutes.get("/:id", async (c) => {
  const db = drizzle(env.DB);
  const deck = await db.select().from(flashcardDecks).where(eq(flashcardDecks.id, c.req.param("id")));
  if (!deck[0]) return c.json({ error: "Not found" }, 404);
  const progress = await db.select().from(flashcardProgress).where(eq(flashcardProgress.deckId, c.req.param("id")));
  return c.json({ ...deck[0], progress });
});

flashcardsRoutes.post("/generate/:noteId", async (c) => {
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
      content: `Create 15 flashcards from these CS study notes.

Return ONLY a valid JSON array, no other text:
[
  {
    "front": "Question or term on front of card",
    "back": "Answer or definition on back of card",
    "hint": "Short optional hint"
  }
]

Notes:
${note[0].extractedText.slice(0, 4000)}`,
    }],
    maxTokens: 2500,
  });

  let cards;
  try {
    cards = parseAIJson(result.text);
    if (!Array.isArray(cards)) throw new Error("Not an array");
  } catch (e) {
    return c.json({ error: "AI returned unexpected format. Please try again.", detail: String(e) }, 500);
  }

  const id = nanoid();
  await db.insert(flashcardDecks).values({
    id,
    noteId: note[0].id,
    title: `Flashcards: ${note[0].filename.replace(/\.[^.]+$/, "")}`,
    cardsJson: JSON.stringify(cards),
    createdAt: Date.now(),
  });

  return c.json({ id, cards });
});

flashcardsRoutes.post("/:id/progress", async (c) => {
  const db = drizzle(env.DB);
  const body = await c.req.json();
  const { cardIndex, status } = body;

  const existing = await db.select().from(flashcardProgress)
    .where(and(
      eq(flashcardProgress.deckId, c.req.param("id")),
      eq(flashcardProgress.cardIndex, cardIndex)
    ));

  const interval = status === "got_it" ? ((existing[0]?.interval || 1) * 2) : 1;
  const nextReview = Date.now() + interval * 24 * 60 * 60 * 1000;

  if (existing[0]) {
    await db.update(flashcardProgress)
      .set({ status, interval, nextReview })
      .where(and(
        eq(flashcardProgress.deckId, c.req.param("id")),
        eq(flashcardProgress.cardIndex, cardIndex)
      ));
  } else {
    await db.insert(flashcardProgress).values({
      id: nanoid(),
      deckId: c.req.param("id"),
      cardIndex,
      status,
      interval,
      nextReview,
    });
  }

  return c.json({ ok: true });
});
