import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const hook = readFileSync(new URL("../hooks/useVoiceTranscription.ts", import.meta.url), "utf8");
const screen = readFileSync(new URL("../app/(tabs)/ai.tsx", import.meta.url), "utf8");

test("voice lifecycle is isolated behind a three-state hook", () => {
  assert.match(hook, /export type VoiceTranscriptionState = "idle" \| "recording" \| "transcribing"/);
  assert.match(screen, /useVoiceTranscription\(\{/);
  assert.doesNotMatch(screen, /useAudioRecorder|setAudioModeAsync|voiceTimerRef|recordingRef|finalizedRecordingUri/);
});

test("native recording uses explicit MPEG-4 AAC with an m4a extension", () => {
  assert.match(hook, /extension: "\.m4a"/);
  assert.match(hook, /outputFormat: "mpeg4" as const/);
  assert.match(hook, /audioEncoder: "aac" as const/);
  assert.match(hook, /outputFormat: IOSOutputFormat\.MPEG4AAC/);
});

test("physical-device upload uses Expo File Base64 and the shared dynamic JSON API client", () => {
  assert.match(hook, /new ExpoFile\(uri\)\.base64\(\)/);
  assert.match(hook, /audioBase64,/);
  assert.match(hook, /mimeType: Platform\.OS === "web" \? "audio\/webm" : "audio\/m4a"/);
  assert.match(hook, /motorcycleId: current\.motorcycleId/);
  assert.match(hook, /requestId: requestId\(\)/);
  assert.match(hook, /"Content-Type": "application\/json"/);
  assert.match(hook, /customFetch<VoiceTranscriptionResult>\("\/api\/ai\/media\/transcribe"/);
  assert.doesNotMatch(hook, /FormData|body\.append|file:\/\//);
  assert.doesNotMatch(hook, /EXPO_PUBLIC_API_URL|https?:\/\//);
});

test("handled recording failures log physical diagnostics and return to idle", () => {
  assert.match(hook, /console\.log\("\[VOICE_PHYSICAL_ERR\]:"/);
  assert.match(hook, /JSON\.stringify\(diagnostic, Object\.getOwnPropertyNames\(diagnostic\)\)/);
  assert.match(hook, /console\.log\("\[VOICE_PERMISSION\]:"/);
  assert.match(hook, /catch \(error\) \{\s+logPhysicalError\(stage, error\);\s+optionsRef\.current\.onError\(optionsRef\.current\.unavailableMessage\)/);
  assert.match(hook, /finally \{[\s\S]*?transition\("idle"\)/);
  assert.doesNotMatch(hook, /console\.(error|warn)/);
  assert.match(screen, /onError: \(message\) => \{\s+setError\(null\);\s+Alert\.alert\(t\("ai\.voiceStart"\), message\)/);
});

test("native permission configuration explicitly includes expo-audio and Android recording", () => {
  const appConfig = readFileSync(new URL("../app.json", import.meta.url), "utf8");
  assert.match(appConfig, /"expo-audio"/);
  assert.match(appConfig, /"android\.permission\.RECORD_AUDIO"/);
  assert.match(appConfig, /RAHAL needs microphone access to analyze your motorcycle voice queries\./);
});

test("composer preserves stop control, waveform, timer, transcript, and credit updates", () => {
  assert.match(screen, /testID="ai-waveform"/);
  assert.match(screen, /voiceDurationSeconds/);
  assert.match(screen, /testID="ai-microphone"[\s\S]*?onPress=\{\(\) => void toggleVoice\(\)\}/);
  assert.match(screen, /setDraft\(\(current\) => current\.trim\(\) \? `\$\{current\.trim\(\)\} \$\{result\.transcript\}` : result\.transcript\)/);
  assert.match(screen, /setCredits\(result\.credits\)/);
});