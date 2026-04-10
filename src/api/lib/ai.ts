import { createOpenAI } from "@ai-sdk/openai";
import { env } from "cloudflare:workers";

export function getAI() {
  return createOpenAI({
    baseURL: env.AI_GATEWAY_BASE_URL,
    apiKey: env.AI_GATEWAY_API_KEY,
  });
}
