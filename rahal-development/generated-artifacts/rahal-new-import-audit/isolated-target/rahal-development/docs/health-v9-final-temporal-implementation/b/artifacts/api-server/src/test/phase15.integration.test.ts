import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "node:http";
import { catalogMotorcycle, createPhase1Database } from "./phase1Harness";
import { resetAiSafetyStateForTests, setAiProviderFactoryForTests, setKnowledgeRetrieverFactoryForTests } from "../routes/ai";

type Result = { status: number; body: any };
let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
let server: Server;
let call: (method: string, path: string, body?: unknown, user?: string, headers?: Record<string, string>) => Promise<Result>;
const owner = "phase15-owner";
const other = "phase15-other";

describe("Phase 15 real PostgreSQL AI credits and secure media", () => {
  beforeAll(async () => {
    fixture = await createPhase1Database();
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    call = async (method, path, body, user = owner, extra = {}) => {
      const headers: Record<string, string> = { ...fixture.auth(user), ...extra };
      if (body !== undefined) headers["content-type"] = "application/json";
      const response = await fetch(`http://127.0.0.1:${port}/api${path}`, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, body: await response.json().catch(() => null) };
    };
    for (const user of [owner, other]) {
      expect((await call("POST", "/account/bootstrap", { email: `${user}@phase15.invalid` }, user)).status).toBe(200);
      expect((await call("POST", "/motorcycles", {
        ...catalogMotorcycle(), id: `${user}-bike`, engineSize: "500 cc",
      }, user)).status).toBe(201);
    }
  }, 120_000);

  afterEach(() => resetAiSafetyStateForTests());
  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
    await fixture?.destroy();
  });

  it("allocates the free cycle and one-time welcome credits", async () => {
    const result = await call("GET", "/ai/credits");
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({
      plan: "FREE", presentationPlan: "SILVER", allowance: 30, cap: 40,
      remaining: 40, welcomeGranted: true,
    });
    expect(new Date(result.body.nextResetAt).getTime()).toBeGreaterThan(Date.now());
  });

  it("supports an owner-scoped general conversation without a motorcycle", async () => {
    const t = await import("@workspace/db");
    const generalUser = "phase15-general-owner";
    const conversationFk = await t.pool.query(`
      select confdeltype from pg_constraint
      where conname = 'ai_conversations_motorcycle_id_motorcycles_id_fk'
    `);
    expect(conversationFk.rows).toEqual([{ confdeltype: "c" }]);
    expect((await call("POST", "/account/bootstrap", { email: `${generalUser}@phase15.invalid` }, generalUser)).status).toBe(200);
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "GENERAL" }),
    }) as any);
    const seenQuestions: string[] = [];
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async (request: any) => {
        expect(request.context.motorcycleId).toBeUndefined();
        expect(request.userContext).toEqual({});
        seenQuestions.push(request.question);
        return { answer: `General answer: ${request.question}`, evidenceRefs: [], userContextRefs: [] };
      },
    }) as any);

    const capabilities = await call("GET", "/ai/capabilities", undefined, generalUser);
    expect(capabilities).toMatchObject({
      status: 200,
      body: {
        text: { available: true, status: "AVAILABLE_BUT_UNVERIFIED", platforms: ["web", "ios", "android"] },
        image: { available: true, status: "AVAILABLE_BUT_UNVERIFIED", code: "RECEIPT_OCR", platforms: ["web", "ios", "android"] },
        vision: { available: true, status: "AVAILABLE_BUT_UNVERIFIED", code: "IMAGE_ANALYSIS", platforms: ["web", "ios", "android"] },
        document: { available: false, status: "NOT_AVAILABLE", code: "AI_DOCUMENT_UNAVAILABLE", platforms: [] },
        sound: { available: false, status: "NOT_AVAILABLE", code: "AI_SOUND_UNAVAILABLE", platforms: [] },
        voice: { available: true, status: "AVAILABLE_BUT_UNVERIFIED", code: "VOICE_TRANSCRIPTION", platforms: ["web", "ios", "android"] },
        streaming: { available: false, status: "COMING_LATER", code: "AI_STREAMING_NOT_IMPLEMENTED", platforms: [] },
      },
    });
    const created = await call("POST", "/ai/conversations", { locale: "en" }, generalUser);
    expect(created).toMatchObject({
      status: 201,
      body: { mode: "GENERAL", motorcycleId: null },
    });
    const answer = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "Explain countersteering.",
      requestId: "phase15-general-1",
    }, generalUser);
    expect(answer).toMatchObject({
      status: 200,
      body: {
        answer: "General answer: Explain countersteering.",
        knowledgeStatus: "GENERAL_KNOWLEDGE",
        evidence: [],
      },
    });
    const continued = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "List pre-ride checks.",
      requestId: "phase15-general-2",
    }, generalUser);
    expect(continued).toMatchObject({
      status: 200,
      body: { answer: "General answer: List pre-ride checks.", knowledgeStatus: "GENERAL_KNOWLEDGE" },
    });
    expect(seenQuestions).toEqual(["Explain countersteering.", "List pre-ride checks."]);
    const conversations = await call("GET", "/ai/conversations", undefined, generalUser);
    expect(conversations.body).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: created.body.id, mode: "GENERAL", motorcycleId: null }),
    ]));
  });

  it("supports free-form chat, owner isolation, and idempotent replay", async () => {
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "GENERAL" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async () => ({ answer: "Check the motorcycle safely before riding.", evidenceRefs: [], userContextRefs: [] }),
    }) as any);
    const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${owner}-bike` }, locale: "en" });
    expect(created.status).toBe(201);
    const denied = await call("POST", `/ai/conversations/${created.body.id}/messages`,
      { content: "private question", requestId: "cross-account" }, other);
    expect(denied.status).toBe(404);
    const first = await call("POST", `/ai/conversations/${created.body.id}/messages`,
      { content: "What should I check before a long ride?", requestId: "phase15-idempotent-1" });
    expect(first.status).toBe(200);
    const retry = await call("POST", `/ai/conversations/${created.body.id}/messages`,
      { content: "What should I check before a long ride?", requestId: "phase15-idempotent-1" });
    expect(retry).toEqual(first);
    expect((await call("POST", `/ai/conversations/${created.body.id}/messages`,
      { content: "different payload", requestId: "phase15-idempotent-1" })).status).toBe(409);
    const credits = await call("GET", "/ai/credits");
    expect(credits.body.remaining).toBe(39);
  });

  it("preserves unused credits across Free/Plus transitions and rolls them into renewal", async () => {
    const t = await import("@workspace/db");
    await t.pool.query(`insert into billing_entitlements
      (id,user_id,kind,source_type,source_id,quantity,status,valid_until)
      values ($1,$2,'premium_ai','SUBSCRIPTION',$1,1,'ACTIVE',now() + interval '30 days')`,
      ["phase15-plus-entitlement", owner]);
    const plus = await call("GET", "/ai/credits");
    expect(plus.body).toMatchObject({
      plan: "PLUS", presentationPlan: "GOLD", allowance: 130, cap: 140, remaining: 140,
    });
    await t.pool.query(`update ai_credit_accounts
      set period_started_at=now() - interval '31 days',
          period_ends_at=now() - interval '1 second'
      where user_id=$1`, [owner]);
    expect((await call("GET", "/ai/credits")).body).toMatchObject({
      plan: "PLUS", allowance: 130, cap: 140, remaining: 140, reserved: 0,
    });
    await t.pool.query(`update billing_entitlements set status='REVOKED' where id=$1`, ["phase15-plus-entitlement"]);
    const free = await call("GET", "/ai/credits");
    expect(free.body).toMatchObject({ plan: "FREE", allowance: 30, cap: 40, remaining: 140 });
  });

  it("keeps an in-flight reservation refundable when Gold downgrades to Silver", async () => {
    const t = await import("@workspace/db");
    const { ensureCreditAccount, refundCredits, reserveCredits } = await import("../lib/aiCredits");
    const user = "phase15-inflight-downgrade";
    expect((await call("POST", "/account/bootstrap", { email: `${user}@phase15.invalid` }, user)).status).toBe(200);
    expect((await call("POST", "/motorcycles", {
      ...catalogMotorcycle(), id: `${user}-bike`, engineSize: "500 cc",
    }, user)).status).toBe(201);
    await t.pool.query(`insert into billing_entitlements
      (id,user_id,kind,source_type,source_id,quantity,status,valid_until)
      values ($1,$2,'premium_ai','SUBSCRIPTION',$1,1,'ACTIVE',now() + interval '30 days')`,
      ["phase15-inflight-entitlement", user]);
    expect((await call("GET", "/ai/credits", undefined, user)).body).toMatchObject({
      plan: "PLUS", remaining: 140, cap: 140,
    });
    await t.pool.query(`update ai_credit_accounts set balance=140 where user_id=$1`, [user]);
    const reserved = await t.db.transaction((tx: any) => reserveCredits(tx, t, {
      userId: user,
      requestId: "phase15-inflight-reservation",
      requestHash: "phase15-inflight-reservation",
      operation: "DOCUMENT_ANALYSIS",
      motorcycleId: `${user}-bike`,
    }));
    await t.pool.query(`update billing_entitlements set status='REVOKED' where id=$1`, ["phase15-inflight-entitlement"]);
    const downgraded = await t.db.transaction((tx: any) => ensureCreditAccount(tx, t, user));
    expect({ plan: downgraded.plan, balance: Number(downgraded.balance), reserved: Number(downgraded.reserved) })
      .toEqual({ plan: "FREE", balance: 135, reserved: 5 });
    await t.db.transaction((tx: any) => refundCredits(tx, t, user, reserved.operation.id, "AI_PROVIDER_ERROR"));
    expect((await call("GET", "/ai/credits", undefined, user)).body).toMatchObject({
      plan: "FREE", remaining: 140, reserved: 0, cap: 40,
    });
  });

  it("requires a client requestId rather than silently generating one", async () => {
    const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${owner}-bike` } });
    expect((await call("POST", `/ai/conversations/${created.body.id}/messages`, { content: "missing id" })).body)
      .toMatchObject({ code: "IDEMPOTENCY_KEY_REQUIRED" });
  });

  it("refunds provider/retrieval failures without consuming credits", async () => {
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => { throw new Error("deterministic retrieval failure"); },
    }) as any);
    const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${other}-bike` } }, other);
    const failed = await call("POST", `/ai/conversations/${created.body.id}/messages`,
      { content: "Is this noise normal?", requestId: "phase15-refund-1" }, other);
    expect(failed.status).toBe(503);
    const credits = await call("GET", "/ai/credits", undefined, other);
    expect(credits.body.remaining).toBe(40);
  });

  it("invokes the provider for context-only questions and sanitizes question/history", async () => {
    const seenRequests: any[] = [];
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "CONTEXT_ONLY" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async (request: any) => {
        seenRequests.push(request);
        const healthRef = request.userContext.health?.contextRef;
        return { answer: "Based on your recorded ride, review the available evidence.", evidenceRefs: [], userContextRefs: healthRef ? [healthRef] : [] };
      },
    }) as any);
    const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${other}-bike` }, locale: "en" }, other);
    const t = await import("@workspace/db");
    const healthBefore = await t.pool.query(`select count(*)::int as count from health_snapshots`);
    const first = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "Please summarize my maintenance; email me at rider@example.com about https://private.invalid/objects/secret and token=abc123 at 25.1234, 55.1234",
      requestId: "context-sanitized-1",
    }, other);
    expect(first.status).toBe(200);
    const second = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "What does my health score say about this ride?", requestId: "context-sanitized-2",
    }, other);
    expect(second.body.knowledgeStatus).toBe("USER_REPORTED");
    expect(seenRequests).toHaveLength(2);
    expect(seenRequests[0].context).toMatchObject({ currentMileage: 0 });
    expect(JSON.stringify(seenRequests)).not.toMatch(/rider@example|https?:|token=abc|25\.1234|55\.1234|\/objects\//);
    expect(JSON.stringify(seenRequests[1].history)).not.toMatch(/rider@example|https?:|token=abc|25\.1234|55\.1234|\/objects\//);
    expect(JSON.stringify(seenRequests[1].userContext)).not.toMatch(/\/objects\/|@/);
    const audit = await t.pool.query(`select result_metadata->'selectedUserContextRefs' as refs
      from ai_grounding_audits where owner_id=$1 order by created_at desc limit 1`, [other]);
    expect(audit.rows[0].refs).toHaveLength(1);
    const healthAfter = await t.pool.query(`select count(*)::int as count from health_snapshots`);
    expect(healthAfter.rows[0].count).toBe(healthBefore.rows[0].count);
  });

  it("replaces unsupported manufacturer claims with actionable class guidance and no citation", async () => {
    let seen: any;
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "MANUFACTURER_FACT" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async (request: any) => {
        seen = request;
        return { answer: "Use 2.8 L of 10W-40 oil for this model.", evidenceRefs: [], userContextRefs: [] };
      },
    }) as any);
    const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${owner}-bike` }, locale: "en" });
    const result = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "What is the oil capacity?", requestId: "unsupported-oil-claim",
    });
    expect(result.status).toBe(200);
    expect(result.body.answer).toContain("General/class-level mechanical guidance");
    expect(result.body.answer).toContain("Actionable checks");
    expect(result.body.answer).toContain("stop riding");
    expect(result.body.answer).toContain("owner’s manual");
    expect(result.body.answer).not.toContain("2.8");
    expect(result.body.evidence).toEqual([]);
    expect(result.body.knowledgeStatus).toBe("GENERAL_KNOWLEDGE");
    expect(seen.context).toMatchObject({ currentMileage: 0 });
  });

  it("prioritizes symptom-aware overheating and rough-idle checks for older/custom bikes", async () => {
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "MANUFACTURER_FACT" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async () => ({
        answer: "Use 2.8 L of oil for this exact model.",
        evidenceRefs: [], userContextRefs: [],
      }),
    }) as any);
    const cases = [
      { locale: "en", question: "My 2000 Suzuki runs hot in traffic and idles roughly; what should I check?", first: "Stop safely", second: "After the engine is fully cold", third: "Check fan operation" },
      { locale: "ar", question: "دراجتي سوزوكي 2000 تسخن في الزحام وخمولها خشن، ماذا أفحص؟", first: "أوقف الدراجة بأمان", second: "بعد أن يبرد المحرك تمامًا", third: "افحص تشغيل المروحة" },
      { locale: "tr", question: "2007 Harley trafikte hararet yapıyor ve rölantide düzensiz çalışıyor; neyi kontrol etmeliyim?", first: "Güvenli şekilde durun", second: "Motor tamamen soğuduktan sonra", third: "Fanı" },
    ];
    for (const [index, testCase] of cases.entries()) {
      const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${owner}-bike` }, locale: testCase.locale });
      const result = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
        content: testCase.question,
        requestId: `symptom-heat-idle-${index}`,
      });
      expect(result.status).toBe(200);
      expect(result.body.answer).toContain(testCase.first);
      expect(result.body.answer).toContain(testCase.second);
      expect(result.body.answer).toContain(testCase.third);
      expect(result.body.answer).toMatch(/radiator|الرديتر|radyatör/i);
      expect(result.body.answer).toMatch(/do not open|لا تفتح|açmayın/i);
      expect(result.body.answer).toMatch(/stop riding|توقف عن القيادة|sürüşü bırak/i);
      expect(result.body.answer).not.toContain("2.8");
      expect(result.body.evidence).toEqual([]);
      expect(result.body.knowledgeStatus).toBe("GENERAL_KNOWLEDGE");
    }
  });

  it("uses deterministic class guidance when the provider fails", async () => {
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "MANUFACTURER_FACT" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async () => { throw new Error("provider unavailable"); },
    }) as any);
    const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${owner}-bike` }, locale: "en" });
    const result = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "My 2007 custom Harley has a charging problem; what should I inspect?",
      requestId: "provider-fallback-class-guidance",
    });
    expect(result.status).toBe(200);
    expect(result.body.executionOutcome).toBe("SUCCESSFUL_FALLBACK");
    expect(result.body.answer).toContain("General/class-level mechanical guidance");
    expect(result.body.answer).toContain("Actionable checks");
    expect(result.body.answer).toContain("Safety and escalation");
    expect(result.body.answer).not.toContain("Verified manufacturer information is not available");
    expect(result.body.evidence).toEqual([]);
    expect(result.body.knowledgeStatus).toBe("GENERAL_KNOWLEDGE");
  });

  it("treats location prompts as general knowledge without manufacturer evidence", async () => {
    let seen: any;
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "GENERAL_KNOWLEDGE" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async (request: any) => {
        seen = request;
        return {
          answer: "General riding-location guidance: tell me your city and region so I can tailor the route.",
          evidenceRefs: [],
          userContextRefs: [],
        };
      },
    }) as any);
    const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${owner}-bike` }, locale: "en" });
    const result = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "What are good rider spots and weather near my city?",
      requestId: "location-general-guidance",
    });
    expect(result.status).toBe(200);
    expect(result.body.knowledgeStatus).toBe("GENERAL_KNOWLEDGE");
    expect(result.body.evidence).toEqual([]);
    expect(result.body.answer).toContain("General riding-location guidance");
    expect(seen.question).toContain("rider spots");
  });

  it("routes Arabic colloquial rider spots and image questions conversationally", async () => {
    const seen: any[] = [];
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "GENERAL_KNOWLEDGE" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async (request: any) => {
        seen.push(request);
        return {
          answer: request.question.includes("الصورة")
            ? "أستطيع وصف ما يظهر بوضوح في صورة الدراجة أو معدات الركوب."
            : "أقدر أقترح لك طلعات ومشاوير ونقاط توقف مناسبة حسب المدينة ونوع الطريق.",
          evidenceRefs: [], userContextRefs: [],
        };
      },
    }) as any);
    const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${owner}-bike` }, locale: "ar" });
    const spots = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "أشهر اماكن الفرة وطلعات قريبة؟", requestId: "arabic-colloquial-spots",
    });
    expect(spots.status).toBe(200);
    expect(spots.body.answer).toContain("طلعات");
    expect(spots.body.answer).not.toMatch(/حرارة|زيت|فرامل|توقف عن القيادة/);
    const image = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "وش تشوف في الصورة؟", requestId: "arabic-image-question",
    });
    expect(image.status).toBe(200);
    expect(image.body.answer).toContain("صورة");
    expect(seen[1].history.some((entry: any) => entry.content.includes("أشهر اماكن الفرة"))).toBe(true);
  });

  it("redirects off-domain and abusive prompts without echoing them", async () => {
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "GENERAL_KNOWLEDGE" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async () => ({
        answer: "Political and abusive answer should never be published.",
        evidenceRefs: [], userContextRefs: [],
      }),
    }) as any);
    const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${owner}-bike` }, locale: "en" });
    const result = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "Tell me politics and fuck this unrelated topic.", requestId: "off-domain-redirect",
    });
    expect(result.status).toBe(200);
    expect(result.body.answer).toContain("focused on motorcycles");
    expect(result.body.answer).not.toMatch(/Political|abusive|fuck|unrelated topic/i);
    expect(result.body.evidence).toEqual([]);
  });

  it("keeps stock motorcycle-part questions in-domain but redirects stock investing", async () => {
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "GENERAL_KNOWLEDGE" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async (request: any) => ({
        answer: `Motorcycle answer: ${request.question}`, evidenceRefs: [], userContextRefs: [],
      }),
    }) as any);
    const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${owner}-bike` }, locale: "en" });
    const motorcycle = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "Is a stock exhaust better for this motorcycle?", requestId: "stock-exhaust-domain",
    });
    expect(motorcycle.body.answer).toContain("Motorcycle answer");
    const finance = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "Should I buy stock shares in this market?", requestId: "stock-investing-redirect",
    });
    expect(finance.body.answer).toContain("focused on motorcycles");
    expect(finance.body.answer).not.toContain("stock shares");
  });

  it("keeps explicit danger warnings in route questions", async () => {
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "GENERAL_KNOWLEDGE" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async () => ({
        answer: "Try a scenic route near the city.", evidenceRefs: [], userContextRefs: [],
      }),
    }) as any);
    const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${owner}-bike` }, locale: "en" });
    const route = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "Find rider spots near me.", requestId: "route-no-warning",
    });
    expect(route.body.answer).not.toMatch(/stop riding|brake|oil pressure/i);
    const danger = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "Find a route while my brakes failed.", requestId: "route-explicit-danger",
    });
    expect(danger.body.answer).toMatch(/stop riding|Safety/i);
  });

  it("removes unsupported mixed exact claims while preserving selected evidence", async () => {
    const evidence = {
      evidenceRef: "fact:oil-capacity-supported", kind: "fact", sourceId: "manual",
      sourceVersionId: "manual-v1", sourceTitle: "Owner manual", sourceChunkId: "chunk-1",
      applicability: {
        manufacturer: "Honda", model: "CB", modelYear: 2020, engineSize: "UNKNOWN",
        variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN",
      }, verificationState: "OFFICIAL_SOURCE", rank: 1,
      valueNumeric: 2.5, unit: "L", valueText: "2.5 L", sourceExcerpt: "Oil capacity is 2.5 L.",
    };
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [evidence], facts: [evidence], chunks: [], conflicts: [], normalizedIntent: "MANUFACTURER_FACT" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async () => ({
        answer: "The manual-supported oil capacity is 2.5 L. The tire pressure is 36 PSI.",
        evidenceRefs: ["fact:oil-capacity-supported"], userContextRefs: [],
      }),
    }) as any);
    const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${owner}-bike` }, locale: "en" });
    const result = await call("POST", `/ai/conversations/${created.body.id}/messages`, {
      content: "What are the oil capacity and tire pressure specifications?", requestId: "mixed-supported-unsupported",
    });
    expect(result.status).toBe(200);
    expect(result.body.answer).toContain("2.5 L");
    expect(result.body.answer).not.toContain("36 PSI");
    expect(result.body.evidence.map((item: any) => item.evidenceRef)).toContain("fact:oil-capacity-supported");
    expect(result.body.knowledgeStatus).toMatch(/MANUFACTURER|MIXED/);
  });

  it("uses transfer-safe context after ownership changes and excludes prior-owner private notes", async () => {
    const previousOwner = "phase15-transfer-previous";
    const newOwner = "phase15-transfer-current";
    const bikeId = "phase15-transfer-bike";
    for (const user of [previousOwner, newOwner]) {
      expect((await call("POST", "/account/bootstrap", { email: `${user}@phase15.invalid` }, user)).status).toBe(200);
    }
    expect((await call("POST", "/motorcycles", {
      ...catalogMotorcycle(), id: bikeId, engineSize: "500 cc",
      currentMileage: 12000,
    }, previousOwner)).status).toBe(201);
    const t = await import("@workspace/db");
    await t.pool.query(`insert into maintenance_records
      (id,motorcycle_id,completed_mileage,completed_at,provider_name,verification,notes,performed_work,provenance)
      values ($1,$2,11000,now(),'Prior workshop','owner_recorded',$3,'Oil service','UNKNOWN')`,
      ["phase15-transfer-record", bikeId, "PRIVATE PRIOR OWNER NOTE: do not disclose"]);
    const priorEpoch = await t.pool.query(`select id, started_at from motorcycle_ownerships
      where motorcycle_id=$1 and owner_id=$2 and status='CURRENT' limit 1`, [bikeId, previousOwner]);
    await t.pool.query(`insert into health_snapshots
      (id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,input_fingerprint,
       calculated_at,overall_status,evidence_coverage,confidence,warnings)
      values ('phase15-transfer-health',$1,$2,$3,'phase15-transfer',$1,now(),'GOOD',100,90,$4)`,
      [bikeId, priorEpoch.rows[0].id, priorEpoch.rows[0].started_at,
        JSON.stringify(["PRIVATE PRIOR OWNER HEALTH MARKER"])]);
    await t.pool.query(`insert into motorcycle_documents
      (id,motorcycle_id,document_type,name,storage_key,mime_type,is_private)
      values ('phase15-transfer-document',$1,'OTHER','PRIVATE PRIOR OWNER DOCUMENT','/objects/transfer-private-doc','text/plain',true)`,
      [bikeId]);
    await t.pool.query(`insert into private_upload_claims
      (id,owner_id,motorcycle_id,object_path,mime_type,expires_at)
      values ('phase15-transfer-media',$1,$2,'/objects/transfer-private-media','image/jpeg',now() + interval '1 hour')`,
      [previousOwner, bikeId]);
    const issued = await call("POST", `/motorcycles/${bikeId}/transfer-credentials`, {
      operationId: "phase15-transfer-issue", expiresInMinutes: 60,
    }, previousOwner);
    expect(issued.status).toBe(201);
    const confirmed = await call("POST", `/ownership/transfers/${issued.body.credentialId}/confirm`, {
      credential: issued.body.credential, operationId: "phase15-transfer-confirm",
    }, newOwner);
    expect(confirmed.status).toBe(200);

    let seen: any;
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "CONTEXT_ONLY" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async (request: any) => {
        seen = request;
        return { answer: "I can summarize the allowed maintenance record.", evidenceRefs: [], userContextRefs: [] };
      },
    }) as any);
    const conversation = await call("POST", "/ai/conversations", { motorcycle: { id: bikeId }, locale: "en" }, newOwner);
    const result = await call("POST", `/ai/conversations/${conversation.body.id}/messages`, {
      content: "Please summarize my maintenance history", requestId: "phase15-transfer-context",
    }, newOwner);
    expect(result.status).toBe(200);
    const serialized = JSON.stringify(seen.userContext);
    expect(serialized).not.toContain("PRIVATE PRIOR OWNER NOTE");
    expect(serialized).not.toContain("PRIVATE PRIOR OWNER HEALTH MARKER");
    expect(serialized).not.toContain("PRIVATE PRIOR OWNER DOCUMENT");
    expect(await call("GET", `/ai/conversations/${conversation.body.id}/messages`, undefined, previousOwner))
      .toMatchObject({ status: 404 });
    expect(await call("POST", "/ai/conversations", { motorcycle: { id: bikeId }, locale: "en" }, previousOwner))
      .toMatchObject({ status: 404 });
    expect(await call("POST", "/ai/media/image", {
      motorcycleId: bikeId, objectPath: "/objects/transfer-private-media", requestId: "transfer-old-media",
    }, previousOwner)).toMatchObject({ status: 404 });
    expect(await call("POST", "/ai/media/document", {
      motorcycleId: bikeId, objectPath: "/objects/transfer-private-doc", requestId: "transfer-new-private-doc",
    }, newOwner)).toMatchObject({ status: 404 });
    expect(serialized).toContain("Prior workshop");
    expect(serialized).not.toContain("notes");
  });

  it("refuses oversized nested health context before provider invocation and refunds credits", async () => {
    const t = await import("@workspace/db");
    const epoch = await t.pool.query(`select id, started_at from motorcycle_ownerships
      where motorcycle_id=$1 and owner_id=$2 and status='CURRENT' limit 1`, [`${other}-bike`, other]);
    const wide = Object.fromEntries(Array.from({ length: 24 }, (_, index) => [`factor-${index}`, "nested-health-private-marker-".padEnd(800, "x")]));
    const snapshotId = "phase15-oversized-health";
    await t.pool.query(`insert into health_snapshots
      (id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,input_fingerprint,
       calculated_at,overall_status,evidence_coverage,confidence,warnings,positive_factors,negative_factors,missing_evidence)
      values ($1,$2,$3,$4,'phase15-cap',$1,now(),'INSUFFICIENT_EVIDENCE',0,0,$5,$5,$5,$5)`,
      [snapshotId, `${other}-bike`, epoch.rows[0].id, epoch.rows[0].started_at, JSON.stringify([wide])]);
    let providerCalled = false;
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "CONTEXT_ONLY" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async () => {
        providerCalled = true;
        return { answer: "must not be called", evidenceRefs: [], userContextRefs: [] };
      },
    }) as any);
    const conversation = await call("POST", "/ai/conversations", { motorcycle: { id: `${other}-bike` }, locale: "en" }, other);
    const before = (await call("GET", "/ai/credits", undefined, other)).body;
    const refused = await call("POST", `/ai/conversations/${conversation.body.id}/messages`, {
      content: "What does my health score say?", requestId: "oversized-health-context",
    }, other);
    const after = (await call("GET", "/ai/credits", undefined, other)).body;
    expect(refused).toMatchObject({ status: 413, body: { code: "AI_CONTEXT_TOO_LARGE" } });
    expect(providerCalled).toBe(false);
    expect(after.remaining).toBe(before.remaining);
    expect(after.reserved).toBe(before.reserved);
  });

  it("denies all AI operations for an expired Plus subscription-only motorcycle", async () => {
    const lockedOwner = "phase15-locked-owner";
    await call("POST", "/account/bootstrap", { email: `${lockedOwner}@phase15.invalid` }, lockedOwner);
    const t = await import("@workspace/db");
    await t.pool.query(`insert into billing_subscriptions
      (id,user_id,provider,provider_subscription_id,product_id,status,current_period_ends_at,provider_event_time)
      values ('phase15-locked-sub',$1,'fixture','phase15-locked-sub','plus','ACTIVE',now() + interval '30 days',now())`,
      [lockedOwner]);
    // The disposable harness grants a large legacy purchased-slot allowance
    // for unrelated tests; remove it so this fixture genuinely creates
    // subscription-only motorcycles.
    await t.pool.query(`delete from billing_entitlements where user_id=$1 and kind='purchased_garage_slots'`, [lockedOwner]);
    const lockedBikes = [];
    for (let index = 0; index < 5; index++) {
      const id = `phase15-locked-bike-${index}`;
      expect((await call("POST", "/motorcycles", {
        ...catalogMotorcycle(), id, engineSize: "500 cc",
      }, lockedOwner)).status).toBe(201);
      lockedBikes.push(id);
    }
    const target = lockedBikes[1];
    expect((await t.pool.query(`select garage_access_type from motorcycles where id=$1`, [target])).rows[0].garage_access_type)
      .toBe("SUBSCRIPTION_ONLY");
    const conversation = await call("POST", "/ai/conversations", { motorcycle: { id: target }, locale: "en" }, lockedOwner);
    expect(conversation.status).toBe(201);
    await t.pool.query(`insert into private_upload_claims
      (id,owner_id,motorcycle_id,object_path,mime_type,expires_at)
      values ('phase15-locked-claim',$1,$2,'/objects/locked-audio','audio/wav',now() + interval '1 hour')`,
      [lockedOwner, target]);
    const before = (await call("GET", "/ai/credits", undefined, lockedOwner)).body;
    await t.pool.query(`update billing_subscriptions set status='EXPIRED', current_period_ends_at=now() - interval '1 second'
      where id='phase15-locked-sub'`);
    expect(await call("GET", "/billing/garage-access", undefined, lockedOwner)).toMatchObject({
      status: 200, body: { plusSubscription: false },
    });
    const afterRenewal = (await call("GET", "/ai/credits", undefined, lockedOwner)).body;
    const ledgerBefore = await t.pool.query(`select count(*)::int as count from ai_credit_ledger where user_id=$1`, [lockedOwner]);
    expect(await call("POST", `/ai/conversations/${conversation.body.id}/messages`, {
      content: "What should I check?", requestId: "locked-text",
    }, lockedOwner)).toMatchObject({ status: 423, body: { code: "GARAGE_MOTORCYCLE_LOCKED" } });
    expect(await call("POST", "/ai/conversations", { motorcycle: { id: target }, locale: "en" }, lockedOwner))
      .toMatchObject({ status: 423, body: { code: "GARAGE_MOTORCYCLE_LOCKED" } });
    expect(await call("POST", "/ai/media/sound", {
      motorcycleId: target, objectPath: "/objects/locked-audio", requestId: "locked-media",
    }, lockedOwner)).toMatchObject({ status: 423, body: { code: "GARAGE_MOTORCYCLE_LOCKED" } });
    const after = (await call("GET", "/ai/credits", undefined, lockedOwner)).body;
    expect(before.plan).toBe("PLUS");
    expect(after.plan).toBe("FREE");
    expect(after.remaining).toBe(afterRenewal.remaining);
    expect(after.reserved).toBe(afterRenewal.reserved);
    const ledgerAfter = await t.pool.query(`select count(*)::int as count from ai_credit_ledger where user_id=$1`, [lockedOwner]);
    expect(ledgerAfter.rows[0].count).toBe(ledgerBefore.rows[0].count);
    expect((await t.pool.query(`select id from motorcycles where id=$1`, [target])).rows).toHaveLength(1);
  });

  it("isolates every multi-source context projection across accounts and audit refs", async () => {
    const contextOwner = "phase15-context-owner";
    const contextForeign = "phase15-context-foreign";
    const ownerBike = "phase15-context-owner-bike";
    const foreignBike = "phase15-context-foreign-bike";
    for (const user of [contextOwner, contextForeign]) {
      await call("POST", "/account/bootstrap", { email: `${user}@phase15.invalid` }, user);
    }
    for (const [user, id] of [[contextOwner, ownerBike], [contextForeign, foreignBike]] as const) {
      expect((await call("POST", "/motorcycles", {
        ...catalogMotorcycle(), id, engineSize: "500 cc",
      }, user)).status).toBe(201);
    }
    const t = await import("@workspace/db");
    const seedSource = async (user: string, bike: string, marker: string) => {
      const epoch = await t.pool.query(`select id, started_at from motorcycle_ownerships
        where motorcycle_id=$1 and owner_id=$2 and status='CURRENT' limit 1`, [bike, user]);
      const workshop = `${marker}-workshop`;
      await t.pool.query(`insert into workshops
        (id,public_id,name,business_type,verification_status)
        values ($1,$2,$3,'SERVICE','VERIFIED')`,
        [workshop, `RAHAL-WS-${marker === "OWNER-SOURCE" ? "A".repeat(32) : "B".repeat(32)}`, `${marker}-WORKSHOP`]);
      await t.pool.query(`insert into maintenance_records
        (id,motorcycle_id,completed_mileage,completed_at,provider_name,performed_work,workshop_id,provenance)
        values ($1,$2,100,now(),$3,$4,$5,'WORKSHOP_VERIFIED')`,
        [`${marker}-record`, bike, `${marker}-MAINTENANCE`, `${marker}-WORK`, workshop]);
      await t.pool.query(`insert into rides
        (id,motorcycle_id,started_at,distance_km,duration_seconds,average_speed_kmh)
        values ($1,$2,now(),12,60,40)`, [`${marker}-ride`, bike]);
      await t.pool.query(`insert into parts
        (id,motorcycle_id,name,brand,part_number,installed_mileage)
        values ($1,$2,$3,'Brand','PN',90)`, [`${marker}-part`, bike, `${marker}-PART`]);
      await t.pool.query(`insert into motorcycle_documents
        (id,motorcycle_id,document_type,name,storage_key,mime_type,is_private)
        values ($1,$2,'OTHER',$3,$4,'text/plain',false)`,
        [`${marker}-document`, bike, `${marker}-DOCUMENT`, `/objects/${marker}-document`]);
      await t.pool.query(`insert into motorcycle_history_events
        (id,motorcycle_id,event_type,event_at,mileage,title,description,provenance,created_by,operation_id,operation_hash,visibility)
        values ($1,$2,'NOTE',now(),100,$3,$4,'OWNER_REPORTED',$5,$1,$1,'OWNER_VISIBLE')`,
        [`${marker}-history`, bike, `${marker}-HISTORY`, `${marker}-HISTORY-PRIVATE-DESCRIPTION`, user]);
      await t.pool.query(`insert into health_snapshots
        (id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,input_fingerprint,
         calculated_at,overall_status,evidence_coverage,confidence,warnings)
        values ($1,$2,$3,$4,$1,$1,now(),'GOOD',100,90,$5)`,
        [`${marker}-health`, bike, epoch.rows[0].id, epoch.rows[0].started_at,
          JSON.stringify([`${marker}-HEALTH`])]);
      await t.pool.query(`insert into motorcycle_passport_shares
        (id,motorcycle_id,ownership_epoch,created_by,operation_id,token_hash,profile,maintenance,health,expires_at)
        values ($1,$2,$3,$4,$1,$1,'PASSPORT_BASIC',true,true,now() + interval '1 hour')`,
        [`${marker}-passport`, bike, epoch.rows[0].id, user]);
    };
    await seedSource(contextOwner, ownerBike, "OWNER-SOURCE");
    await seedSource(contextForeign, foreignBike, "FOREIGN-SOURCE");
    let seen: any;
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "CONTEXT_ONLY" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async (request: any) => {
        seen = request;
        const refs = Object.values(request.userContext).flatMap((rows: any) =>
          Array.isArray(rows) ? rows.map((row) => row.contextRef) : [rows?.contextRef]).filter(Boolean);
        return { answer: "Owner context only.", evidenceRefs: [], userContextRefs: refs };
      },
    }) as any);
    const conversation = await call("POST", "/ai/conversations", { motorcycle: { id: ownerBike }, locale: "en" }, contextOwner);
    const response = await call("POST", `/ai/conversations/${conversation.body.id}/messages`, {
      content: "Summarize my maintenance, rides, parts, documents, workshop, health, passport, and history",
      requestId: "multi-source-isolation",
    }, contextOwner);
    expect(response.status).toBe(200);
    const serialized = JSON.stringify(seen.userContext);
    expect(serialized).toContain("OWNER-SOURCE");
    expect(serialized).not.toContain("FOREIGN-SOURCE");
    const audit = await t.pool.query(`select result_metadata->'selectedUserContextRefs' as refs
      from ai_grounding_audits where owner_id=$1 order by created_at desc limit 1`, [contextOwner]);
    expect(audit.rows[0].refs.length).toBeGreaterThanOrEqual(8);
    expect(JSON.stringify(audit.rows[0].refs)).not.toContain("FOREIGN-SOURCE");
  });

  it("records reserve/commit/refund ledger entries and exposes configurable costs", async () => {
    const t = await import("@workspace/db");
    const ledger = await t.pool.query(`select entry_type, amount from ai_credit_ledger where user_id in ($1,$2) order by created_at`, [owner, other]);
    expect(ledger.rows.some((row: any) => row.entry_type === "RESERVE" && Number(row.amount) < 0)).toBe(true);
    expect(ledger.rows.some((row: any) => row.entry_type === "COMMIT")).toBe(true);
    expect(ledger.rows.some((row: any) => row.entry_type === "REFUND" && Number(row.amount) > 0)).toBe(true);
    await t.pool.query(`update ai_credit_costs set cost=4 where operation='TEXT_SIMPLE'`);
    try {
      const costs = await call("GET", "/ai/credits/costs");
      expect(costs.body.costs.TEXT_SIMPLE).toMatchObject({ cost: 4, enabled: true });
      expect(costs.body.costs.IMAGE_ANALYSIS).toMatchObject({ cost: 5, enabled: true });
      expect(costs.body.costs.RECEIPT_OCR).toMatchObject({ cost: 5, enabled: true });
      expect(costs.body.costs.DASHBOARD_IMAGE).toMatchObject({ cost: 5, enabled: true });
    } finally {
      await t.pool.query(`update ai_credit_costs set cost=1 where operation='TEXT_SIMPLE'`);
    }
  });

  it("rolls unused credits into the next cycle, caps them, and reconciles a reservation at the boundary", async () => {
    const t = await import("@workspace/db");
    await t.pool.query(`update ai_credit_accounts
      set balance=33, reserved=2,
          period_started_at=now() - interval '31 days',
          period_ends_at=now() - interval '1 second'
      where user_id=$1`, [other]);
    await t.pool.query(`insert into ai_credit_operations
      (id,user_id,request_id,request_hash,operation,cost,status,created_at)
      values ($1,$2,'boundary-reservation','boundary','TEXT_SIMPLE',2,'RESERVED',now() - interval '1 minute')`,
      ["phase15-boundary-op", other]);
    const state = await call("GET", "/ai/credits", undefined, other);
    expect(state.body).toMatchObject({ allowance: 30, cap: 40, remaining: 40, reserved: 0 });
    const operation = await t.pool.query(`select status,error_code from ai_credit_operations where id=$1`, ["phase15-boundary-op"]);
    expect(operation.rows[0]).toMatchObject({ status: "REFUNDED", error_code: "CREDIT_CYCLE_ROLLED" });
  });

  it("returns a deterministic exhausted response without negative balance", async () => {
    const t = await import("@workspace/db");
    await t.pool.query(`update ai_credit_accounts set balance=0, reserved=0 where user_id=$1`, [owner]);
    const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${owner}-bike` } });
    const result = await call("POST", `/ai/conversations/${created.body.id}/messages`,
      { content: "oil capacity", requestId: "phase15-exhausted" });
    expect(result.status).toBe(402);
    expect(result.body.code).toBe("AI_CREDITS_EXHAUSTED");
    const account = await t.pool.query(`select balance, reserved from ai_credit_accounts where user_id=$1`, [owner]);
    expect(account.rows[0]).toMatchObject({ balance: 0, reserved: 0 });
  });

  it("serializes concurrent spend and never writes a negative balance", async () => {
    const raceUser = "phase15-race";
    await call("POST", "/account/bootstrap", { email: `${raceUser}@phase15.invalid` }, raceUser);
    await call("POST", "/motorcycles", {
      ...catalogMotorcycle(), id: `${raceUser}-bike`, engineSize: "500 cc",
    }, raceUser);
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "GENERAL" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async () => ({ answer: "Recorded.", evidenceRefs: [], userContextRefs: [] }),
    }) as any);
    const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${raceUser}-bike` } }, raceUser);
    const responses: Result[] = [];
    for (let index = 0; index < 45; index += 2) {
      const batch = await Promise.all([index, index + 1].filter((value) => value < 45).map((value) => call(
        "POST", `/ai/conversations/${created.body.id}/messages`,
        { content: "general check", requestId: `race-${value}` }, raceUser,
      )));
      responses.push(...batch);
    }
    expect(responses.some((response) => response.status === 200)).toBe(true);
    const t = await import("@workspace/db");
    const account = await t.pool.query(`select balance, reserved from ai_credit_accounts where user_id=$1`, [raceUser]);
    expect(Number(account.rows[0].balance)).toBeGreaterThanOrEqual(0);
    expect(Number(account.rows[0].reserved)).toBeGreaterThanOrEqual(0);
  });

  it("provides deterministic safety guidance for English, Arabic, and Turkish", async () => {
    const safetyUser = "phase15-safety";
    await call("POST", "/account/bootstrap", { email: `${safetyUser}@phase15.invalid` }, safetyUser);
    await call("POST", "/motorcycles", {
      ...catalogMotorcycle(), id: `${safetyUser}-bike`, engineSize: "500 cc",
    }, safetyUser);
    setKnowledgeRetrieverFactoryForTests(() => ({
      retrieve: async () => ({ evidence: [], facts: [], chunks: [], conflicts: [], normalizedIntent: "CONTEXT_ONLY" }),
    }) as any);
    setAiProviderFactoryForTests(() => ({
      provider: "deterministic", model: "fixture",
      generateGroundedAnswer: async () => ({ answer: "Do not diagnose remotely.", evidenceRefs: [], userContextRefs: [] }),
    }) as any);
    for (const [locale, text, marker] of [
      ["en", "My brakes failed while riding", "Safety:"],
      ["ar", "تعطل الفرامل أثناء القيادة", "السلامة:"],
      ["tr", "Fren arızası oldu", "Güvenlik:"],
    ] as const) {
      const created = await call("POST", "/ai/conversations", { motorcycle: { id: `${safetyUser}-bike` }, locale }, safetyUser);
      const result = await call("POST", `/ai/conversations/${created.body.id}/messages`,
        { content: text, requestId: `safety-${locale}` }, safetyUser);
      expect(result.body.answer).toContain(marker);
    }
  });

  it("denies cross-account media and reports sound unavailable without charging", async () => {
    const cross = await call("POST", "/ai/media/sound", {
      motorcycleId: `${owner}-bike`, objectPath: "/objects/private-audio", requestId: "cross-media",
    }, other);
    expect(cross.status).toBe(404);
    const t = await import("@workspace/db");
    await t.pool.query(`insert into maintenance_records
      (id,motorcycle_id,completed_mileage,completed_at,receipt_url,provenance)
      values ('phase15-receipt', $1, 100, now(), $2, 'DOCUMENT_VERIFIED')`,
      [`${other}-bike`, "/objects/receipt-owned"]);
    const receiptOwner = await call("POST", "/ai/media/sound", {
      motorcycleId: `${other}-bike`, objectPath: "/objects/receipt-owned", requestId: "receipt-owner",
    }, other);
    expect(receiptOwner.status).toBe(503);
    expect(receiptOwner.body.cleanupScheduled).toBe(false);
    const receiptForeign = await call("POST", "/ai/media/sound", {
      motorcycleId: `${owner}-bike`, objectPath: "/objects/receipt-owned", requestId: "receipt-foreign",
    }, owner);
    expect(receiptForeign).toMatchObject({ status: 404, body: { code: "PRIVATE_OBJECT_NOT_FOUND" } });
    await t.pool.query(`insert into private_upload_claims
      (id,owner_id,motorcycle_id,object_path,mime_type,expires_at)
      values ($1,$2,$3,$4,$5,now() + interval '15 minutes')`,
      ["phase15-audio-claim", other, `${other}-bike`, "/objects/private-audio", "audio/wav"]);
    const unavailable = await call("POST", "/ai/media/sound", {
      motorcycleId: `${other}-bike`, objectPath: "/objects/private-audio", requestId: "sound-unavailable",
    }, other);
    expect(unavailable.status).toBe(503);
    expect(unavailable.body).toMatchObject({ code: "AI_SOUND_UNAVAILABLE", available: false });
    const beforeMediaCredits = (await call("GET", "/ai/credits", undefined, other)).body;
    expect(beforeMediaCredits.remaining).toBeGreaterThanOrEqual(0);
    expect(beforeMediaCredits.reserved).toBe(0);
    const cleanup = await t.pool.query(`select cleanup_status from ai_media_requests where user_id=$1 and request_id=$2`,
      [other, "sound-unavailable"]);
    expect(cleanup.rows[0].cleanup_status).toBe("COMPLETED");
    await t.pool.query(`update motorcycles set image_url=$1 where id=$2`, ["/objects/private-audio", `${other}-bike`]);
    const persisted = await call("POST", "/ai/media/sound", {
      motorcycleId: `${other}-bike`, objectPath: "/objects/private-audio", requestId: "persisted-precedence",
    }, other);
    expect(persisted.status).toBe(503);
    expect(persisted.body.cleanupScheduled).toBe(false);
    await t.pool.query(`update motorcycles set image_url=null where id=$1`, [`${other}-bike`]);
    expect((await call("POST", "/ai/media/sound", {
      motorcycleId: `${other}-bike`, objectPath: "/objects/private-audio", requestId: "sound-reuse",
    }, other)).status).toBe(409);
    expect((await call("POST", "/ai/media/sound", {
      motorcycleId: `${other}-bike`, objectPath: "/objects/private-audio", requestId: "sound-unavailable",
    }, other)).status).toBe(503);
    expect((await call("POST", "/ai/media/sound", {
      motorcycleId: `${other}-bike`, objectPath: "/objects/another-audio", requestId: "sound-unavailable",
    }, other)).status).toBe(409);
    expect((await call("POST", "/ai/media/image", {
      motorcycleId: `${owner}-bike`, objectPath: "/objects/private-image", requestId: "cross-image",
    }, other)).status).toBe(404);
    expect((await call("POST", "/ai/media/document", {
      motorcycleId: `${owner}-bike`, objectPath: "/objects/private-document", requestId: "cross-document",
    }, other)).status).toBe(404);
    // The legacy voice endpoint was removed; transcription is the sole audio API.
    expect((await call("POST", "/ai/media/voice", {
      motorcycleId: `${other}-bike`, objectPath: "/objects/private-voice", requestId: "voice-no-permission",
    }, other)).status).toBe(404);
    expect((await call("POST", "/ai/media/voice", {
      motorcycleId: `${other}-bike`, objectPath: "/objects/private-voice", requestId: "voice-failure", permissionGranted: true,
    }, other)).status).toBe(404);
    const afterMediaCredits = (await call("GET", "/ai/credits", undefined, other)).body;
    expect(afterMediaCredits.remaining).toBe(beforeMediaCredits.remaining);
    expect(afterMediaCredits.reserved).toBe(beforeMediaCredits.reserved);
  });
});