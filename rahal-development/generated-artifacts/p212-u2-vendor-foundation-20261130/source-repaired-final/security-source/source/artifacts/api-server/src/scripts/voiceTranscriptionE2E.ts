import { readFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { DEVELOPMENT_MOCK_TOKEN } from "../lib/developmentMockAuth";

type CreditState = {
  remaining: number;
};

type VoiceResponse = {
  transcript?: string;
  credits?: CreditState;
  error?: string;
  code?: string;
};

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

async function jsonResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let body: unknown;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${JSON.stringify(body)}`);
  }
  return body as T;
}

async function main() {
  const apiUrl = new URL(required("VOICE_TEST_API_URL"));
  const audioPath = resolve(process.env.INIT_CWD || process.cwd(), required("VOICE_TEST_AUDIO_PATH"));
  const configuredToken = process.env.VOICE_TEST_AUTH_TOKEN?.trim();
  const canUseDevelopmentToken = process.env.NODE_ENV === "development" &&
    process.env.VOICE_TEST_ALLOW_DEVELOPMENT_TOKEN === "1" &&
    apiUrl.protocol === "https:";
  const token = configuredToken || (canUseDevelopmentToken ? DEVELOPMENT_MOCK_TOKEN : "");
  if (!token) {
    throw new Error("VOICE_TEST_AUTH_TOKEN is required unless development mock access is explicitly enabled");
  }

  const headers = { authorization: `Bearer ${token}` };
  const motorcycles = await jsonResponse<Array<{ id: string }>>(
    await fetch(new URL("/api/motorcycles", apiUrl), { headers }),
  );
  const motorcycleId = process.env.VOICE_TEST_MOTORCYCLE_ID?.trim() || motorcycles[0]?.id;
  if (!motorcycleId) throw new Error("The authenticated test account has no motorcycle");

  const creditsBefore = await jsonResponse<CreditState>(
    await fetch(new URL("/api/ai/credits", apiUrl), { headers }),
  );
  const bytes = await readFile(audioPath);
  const form = new FormData();
  form.append("audio", new Blob([bytes], { type: "audio/m4a" }), basename(audioPath));
  form.append("motorcycleId", motorcycleId);
  form.append("requestId", `voice-live-${crypto.randomUUID()}`);

  const response = await fetch(new URL("/api/ai/media/transcribe", apiUrl), {
    method: "POST",
    headers,
    body: form,
  });
  const result = await jsonResponse<VoiceResponse>(response);
  if (!result.transcript?.trim()) throw new Error("The endpoint returned an empty transcript");
  if (result.credits?.remaining !== creditsBefore.remaining - 1) {
    throw new Error(
      `Expected exactly one committed credit; before=${creditsBefore.remaining}, after=${result.credits?.remaining}`,
    );
  }

  console.log(JSON.stringify({
    status: response.status,
    transcript: result.transcript,
    creditsBefore: creditsBefore.remaining,
    creditsAfter: result.credits.remaining,
  }));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});