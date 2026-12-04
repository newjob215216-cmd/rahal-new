import type { AIProvider, GroundedGeneration, GroundedGenerationRequest } from "./aiGrounding";
import { buildGroundedPrompt, parseProviderOutput } from "./aiGrounding";
import type { AccountDispatch } from "./accountDeletionState";

const MODEL = "gpt-5.6-terra";

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Object.assign(new Error("AI provider timed out"), { code: "AI_PROVIDER_TIMEOUT" })), timeoutMs);
    promise.then((value) => { clearTimeout(timer); resolve(value); }, (error) => { clearTimeout(timer); reject(error); });
  });
}

export class OpenAIProvider implements AIProvider {
  readonly provider = "openai";
  readonly model = MODEL;

  async generateGroundedAnswer(request: GroundedGenerationRequest, timeoutMs = 30_000, dispatch?: AccountDispatch): Promise<GroundedGeneration> {
    const { openai } = await import("@workspace/integrations-openai-ai-server");
    const prompt = buildGroundedPrompt(request);
    // The SDK awaits preparation before fetch. Fence fetch itself, not only
    // this async method; disable SDK retries of a possibly transmitted body.
    const client = dispatch ? openai.withOptions({
      maxRetries: 0, fetch: (url, init) => dispatch(() => fetch(url, init)),
    }) : openai;
    const result = await withTimeout(client.chat.completions.create({
      model: MODEL,
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: prompt.systemInstructions },
        { role: "user", content: JSON.stringify(prompt.dataPayload) },
      ],
      response_format: { type: "json_object" },
    }), timeoutMs);
    const content = result.choices[0]?.message?.content ?? "";
    return parseProviderOutput(content, new Set(request.evidence.map((item) => item.evidenceRef)));
  }
}
