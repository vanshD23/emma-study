import { Hono } from "hono";
import { streamText } from "ai";
import { getAI } from "../lib/ai";
import { drizzle } from "drizzle-orm/d1";
import { env } from "cloudflare:workers";
import { notes } from "../database/schema";
import { eq } from "drizzle-orm";

export const agentRoutes = new Hono();

agentRoutes.post("/messages", async (c) => {
  const body = await c.req.json();
  const messages = body.messages ?? [];
  const noteId = body.noteId;

  // Optionally load note context
  let systemPrompt = `You are EmmaStudy AI — a warm, encouraging CS tutor for a student.

You help with:
- Explaining CS concepts clearly (algorithms, data structures, OS, DBMS, networks, programming)
- Answering questions about uploaded study notes
- Giving mini verbal quizzes on request
- Breaking down complex topics step by step
- Memory tricks and analogies

Keep answers clear, structured, and encouraging. Use bullet points when helpful.`;

  if (noteId) {
    try {
      const db = drizzle(env.DB);
      const note = await db.select().from(notes).where(eq(notes.id, noteId));
      if (note[0]?.extractedText) {
        systemPrompt += `\n\nContext from the student's note "${note[0].filename}":\n\n${note[0].extractedText.slice(0, 3000)}`;
      }
    } catch {}
  }

  // Normalize messages to AI SDK format
  // The new @ai-sdk/react v6 sends messages with a `parts` array or plain `content`
  const formattedMessages: Array<{ role: "user" | "assistant"; content: string }> = [];

  for (const m of messages) {
    const role = m.role === "user" ? "user" : "assistant";
    let content = "";

    if (typeof m.content === "string" && m.content.trim()) {
      content = m.content;
    } else if (Array.isArray(m.parts)) {
      const textPart = m.parts.find((p: any) => p.type === "text");
      if (textPart?.text) content = textPart.text;
    } else if (typeof m.content === "object" && m.content !== null) {
      content = JSON.stringify(m.content);
    }

    if (content.trim()) {
      formattedMessages.push({ role, content });
    }
  }

  if (formattedMessages.length === 0) {
    return c.json({ error: "No valid messages" }, 400);
  }

  const openai = getAI();

  const result = streamText({
    model: openai.chat("anthropic/claude-haiku-4.5"),
    system: systemPrompt,
    messages: formattedMessages,
    maxTokens: 1500,
  });

  // toUIMessageStreamResponse is what @ai-sdk/react v6 useChat expects
  return result.toUIMessageStreamResponse();
});
