import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  aiErrorKind,
  aiContextKey,
  canSpendCredits,
  configuredCreditCost,
  formatResetLabel,
  shouldReuseRequestId,
} from "./aiPhase15Policy.ts";

test("uses only server-returned credit prices for UX prediction", () => {
  const costs = {
    TEXT_SIMPLE: { cost: 7, enabled: true },
    IMAGE_ANALYSIS: { cost: 9, enabled: true },
    DOCUMENT_ANALYSIS: { cost: 5, enabled: false },
  };
  assert.equal(configuredCreditCost(costs, "TEXT_SIMPLE"), 7);
  assert.equal(configuredCreditCost(costs, "IMAGE_ANALYSIS"), 9);
  assert.equal(configuredCreditCost(costs, "DOCUMENT_ANALYSIS"), undefined);
  assert.equal(configuredCreditCost(null, "TEXT_SIMPLE"), undefined);
});

test("never treats a known exhausted balance as spendable", () => {
  assert.equal(canSpendCredits({ remaining: 0 }, 1), false);
  assert.equal(canSpendCredits({ remaining: 2 }, 3), false);
  assert.equal(canSpendCredits({ remaining: 3 }, 3), true);
  // A missing snapshot should not block a server-authorized request.
  assert.equal(canSpendCredits(null, undefined), true);
});

test("renders server-configured Plus pricing without granting or changing credits", () => {
  const plusCosts = {
    TEXT_SIMPLE: { cost: 2, enabled: true },
    IMAGE_ANALYSIS: { cost: 4, enabled: true },
  };
  assert.equal(configuredCreditCost(plusCosts, "TEXT_SIMPLE"), 2);
  assert.equal(canSpendCredits({ remaining: 0, nextResetAt: "2030-02-01T00:00:00.000Z" }, 2), false);
  assert.equal(canSpendCredits({ remaining: 2, nextResetAt: "2030-02-01T00:00:00.000Z" }, 2), true);
});

test("maps server failures to safe UX states", () => {
  assert.equal(aiErrorKind({ status: 402 }), "credits");
  assert.equal(aiErrorKind({ status: 403 }), "unauthorized");
  assert.equal(aiErrorKind({ status: 503 }), "unavailable");
  assert.equal(aiErrorKind(new Error("offline")), "generic");
});

test("only ambiguous network outcomes reuse an idempotency key", () => {
  assert.equal(shouldReuseRequestId({ status: 503 }), false);
  assert.equal(shouldReuseRequestId({ status: 504 }), false);
  assert.equal(shouldReuseRequestId(new Error("AI provider failure")), false);
  assert.equal(shouldReuseRequestId(new TypeError("Network request failed")), true);
  assert.equal(shouldReuseRequestId(new Error("offline connection lost")), true);
});

test("general and motorcycle sends use one stable context key", () => {
  assert.equal(aiContextKey(undefined), "general");
  assert.equal(aiContextKey(null), "general");
  assert.equal(aiContextKey("bike-a"), "bike-a");
  assert.equal(aiContextKey(undefined), aiContextKey(null));
  assert.notEqual(aiContextKey(undefined), aiContextKey("bike-a"));
});

test("formats only valid server reset timestamps", () => {
  assert.equal(formatResetLabel(undefined, "en"), null);
  assert.equal(formatResetLabel("not-a-date", "en"), null);
  assert.match(formatResetLabel("2030-01-02T00:00:00.000Z", "en") ?? "", /2030/);
});

test("screen contains an explicit motorcycle isolation boundary", () => {
  const source = fs.readFileSync("app/(tabs)/ai.tsx", "utf8");
  assert.match(source, /activeBikeRef/);
  assert.match(source, /requestContextKey/);
  assert.match(source, /aiContextKey\(selectedMotorcycle\?\.id\)/);
  assert.match(source, /serverLocked/);
});

test("media and voice controls follow server capabilities", () => {
  const source = fs.readFileSync("app/(tabs)/ai.tsx", "utf8");
  assert.match(source, /analyzeAiImage/);
  assert.match(source, /getAiCapabilities/);
  assert.match(source, /capabilities\?\.image\?\.available === true/);
  assert.match(source, /capabilities\?\.voice\?\.available === true/);
  assert.match(source, /useVoiceTranscription/);
});

test("text requests carry a stable idempotency key and server cost config", () => {
  const source = fs.readFileSync("app/(tabs)/ai.tsx", "utf8");
  assert.match(source, /requestId/);
  assert.match(source, /lastRequestId/);
  assert.match(source, /getAiCreditCosts/);
  assert.match(source, /configuredCreditCost/);
  assert.match(source, /shouldReuseRequestId/);
  assert.match(source, /setLastRequestId\(null\)/);
});

test("provider-unavailable and refund outcomes are visible and never fabricated", () => {
  const source = fs.readFileSync("app/(tabs)/ai.tsx", "utf8");
  assert.match(source, /ai\.unavailable/);
  assert.match(source, /setMessages\(\(current\) => current\.filter/);
  assert.match(source, /setLoading\(false\)/);
  assert.match(source, /shouldReuseRequestId/);
  // A known provider failure gets a fresh request id: the server has refunded
  // or terminally recorded the prior operation.
  assert.equal(shouldReuseRequestId({ status: 503 }), false);
});

test("credits-unavailable state does not invent a balance or disable recovery", () => {
  const source = fs.readFileSync("app/(tabs)/ai.tsx", "utf8");
  assert.match(source, /creditsUnavailable/);
  assert.match(source, /creditsUnavailable\s*\n\s*\? t\("ai\.creditsUnavailable"\)/);
  assert.match(source, /const creditRemaining = credits \? formatNumber\(Math\.max\(0, credits\.remaining\)\) : "—"/);
  assert.match(source, /creditsLoading/);
  assert.equal(canSpendCredits(null, undefined), true);
});

test("conversation history uses the owner-scoped server listing and can reload", () => {
  const source = fs.readFileSync("app/(tabs)/ai.tsx", "utf8");
  assert.match(source, /listAiConversations/);
  assert.match(source, /listAiMessages\(item\.id\)/);
  assert.match(source, /setConversationId\(item\.id\)/);
});