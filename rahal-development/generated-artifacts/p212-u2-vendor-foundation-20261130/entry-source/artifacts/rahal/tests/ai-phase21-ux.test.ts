import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";

test("Phase 2.1 AI UX: keyboard-safe composer docking", () => {
  const source = fs.readFileSync("app/(tabs)/ai.tsx", "utf8");

  // 1. The composer participates in flex layout and moves above the keyboard.
  assert.match(source, /dockedFooterContainer/);
  assert.doesNotMatch(source, /dockedFooterContainer: \{[^}]*position: "absolute"/);
  assert.match(source, /behavior=\{Platform\.OS === "ios" \? "padding" : "height"\}/);
  assert.match(source, /keyboardVerticalOffset=\{0\}/);
  assert.match(source, /automaticOffset/);
  assert.match(source, /keyboardShouldPersistTaps="handled"/);
  assert.match(source, /keyboardDismissMode=\{Platform\.OS === "ios" \? "interactive" : "on-drag"\}/);
  assert.match(source, /keyboardVisible \? 10 : tabBarReservation \+ 10/);
  assert.match(source, /Platform\.OS === "web" \? 84 : 49 \+ insets\.bottom/);

  // 2. Location chooser UI presence
  assert.match(source, /showLocationChooser && \(/);
  assert.match(source, /selectedLocation && \(/);

  // 3. Location contextual prompt formation
  assert.match(source, /\`\$\{promptText\} in \$\{selectedLocation\.label\}\`/);

  // 4. Accessibility roles
  assert.match(source, /accessibilityRole="button"/);
  assert.match(source, /accessibilityRole="search"/);
  assert.match(source, /accessibilityState=\{\{ disabled:/);
});

test("Phase 2.2 AI UX: image messages use vision unless explicitly receipt-like", () => {
  const source = fs.readFileSync("app/(tabs)/ai.tsx", "utf8");
  assert.match(source, /attachmentUri: pendingAsset\.uri/);
  assert.match(source, /<Image/);
  assert.match(source, /analyzeVisionImage/);
  assert.match(source, /isReceiptPrompt/);
  assert.match(source, /setPendingAsset\(null\)/);
  assert.match(source, /\/api\/ai\/media\/vision/);
  assert.match(source, /IMAGE_ANALYSIS/);
  assert.match(source, /RECEIPT_OCR/);
  const policy = fs.readFileSync("lib/smartScannerConsentPolicy.ts", "utf8");
  assert.match(policy, /const RECEIPT_CONTEXT =/);
  assert.doesNotMatch(policy, /RECEIPT_CONTEXT.*scan|RECEIPT_CONTEXT.*ocr/);
  assert.match(policy, /workshop\\s\+bill/);
  assert.match(policy, /bakım\\s\+faturası/);
  assert.match(source, /content: content \|\| t\("ai\.imageQuestion"\)/);
  assert.doesNotMatch(source, /Please describe the motorcycle-related observations/);
});

test("Phase 2.4 AI UX: metered waveform stays in composer and voice does not auto-send", () => {
  const source = fs.readFileSync("app/(tabs)/ai.tsx", "utf8");
  const voice = fs.readFileSync("hooks/useVoiceTranscription.ts", "utf8");
  assert.match(voice, /isMeteringEnabled:\s*true/);
  assert.match(voice, /useAudioRecorderState\(recorder,\s*80\)/);
  assert.match(voice, /recorderState\.metering/);
  assert.match(source, /testID="ai-waveform"/);
  assert.match(source, /voiceState === "recording"/);
  assert.match(source, /setDraft\(\(current\).*result\.transcript/);
  assert.doesNotMatch(`${source}\n${voice}`, /transcribeAiVoice[\s\S]{0,2500}send\(/);
  assert.match(voice, /IOSOutputFormat\.MPEG4AAC/);
  assert.match(voice, /extension: "\.m4a"/);
  assert.match(voice, /new ExpoFile\(uri\)\.base64\(\)/);
  assert.match(voice, /audioBase64/);
  assert.match(voice, /"Content-Type": "application\/json"/);
  assert.match(voice, /"audio\/m4a"/);
  assert.doesNotMatch(voice, /FormData|body\.append|file:\/\//);
  assert.doesNotMatch(voice, /recording\.caf|audio\/caf/);
});

test("Phase 2.1 AI UX: Localization Parity", () => {
  const source = fs.readFileSync("localization/index.ts", "utf8");
  const keys = [
    "ai.locationPlaceholder",
    "ai.currentLocation",
    "ai.locationRequired",
    "ai.locationPermission",
    "ai.locationContext",
    "ai.placeholder"
  ];
  for (const key of keys) {
    const count = [...source.matchAll(new RegExp(`"${key.replaceAll(".", "\\.")}"\\s*:\\s*"`, "g"))].length;
    assert.ok(count >= 3, `${key} must have English, Arabic, and Turkish values`);
  }
  assert.match(source, /"ai\.placeholder":\s*"اسأل رحال…"/);
});
