import { stepCountIs, SystemModelMessage, ToolLoopAgent } from "ai";
import dedent from "dedent";
import { env } from "cloudflare:workers";
import { createOpenAI } from "@ai-sdk/openai";

export function createAgent(notesContext: string = "") {
  const openai = createOpenAI({
    baseURL: env.AI_GATEWAY_BASE_URL,
    apiKey: env.AI_GATEWAY_API_KEY,
  });

  const INSTRUCTIONS: SystemModelMessage[] = [
    {
      role: "system",
      content: dedent`You are EmmaStudy AI — a smart, encouraging study tutor for a Computer Science student.

You help with:
- Explaining CS concepts clearly (algorithms, data structures, OS, DBMS, networks, programming)
- Answering questions about uploaded study notes
- Testing knowledge through mini verbal quizzes
- Breaking down complex topics into simple steps
- Providing memory tricks and analogies

Tone: warm, encouraging, like a smart friend who happens to be a CS expert.
Keep answers focused and concise. Use bullet points and structure when helpful.

${notesContext ? `Context from the student's notes:\n${notesContext}` : "No notes context provided — answer from general CS knowledge."}`,
    },
  ];

  return new ToolLoopAgent({
    model: openai.chat("anthropic/claude-sonnet-4.5"),
    instructions: INSTRUCTIONS,
    tools: {},
    stopWhen: [stepCountIs(50)],
  });
}
