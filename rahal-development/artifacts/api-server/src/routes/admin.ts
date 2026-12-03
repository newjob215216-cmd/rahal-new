import { Router, type IRouter, type Request, type Response } from "express";
import { parseUntrustedInput } from "../lib/untrustedValidation";
import type { z } from "zod";
import { randomUUID } from "node:crypto";
import { and, eq, sql, type SQL } from "drizzle-orm";
import {
  GetAdminAiQueryParams,
  GetAdminDashboardResponse,
  GetAdminIdentityResponse,
  GetAdminQrPassportResponse,
  GetAdminSystemHealthResponse,
  ListAdminAuditLogsQueryParams,
  ListAdminAuditLogsResponse,
  ListAdminGaragesQueryParams,
  ListAdminGaragesResponse,
  ListAdminMotorcyclesQueryParams,
  ListAdminMotorcyclesResponse,
  ListAdminSubscriptionsQueryParams,
  ListAdminSubscriptionsResponse,
  ListAdminUsersQueryParams,
  ListAdminUsersResponse,
} from "@workspace/api-zod";
import { adminAuditLogsTable, adminPrincipalsTable, db, motorcycleConfigurationsTable, motorcycleKnowledgeProfilesTable } from "@workspace/db";
import { authenticatedUserId } from "../lib/authenticatedUser";

const router: IRouter = Router();
const MAX_PAGE_SIZE = 100;
const ALLOWED_DATE_KEYS = new Set(["createdFrom", "createdTo", "dateFrom", "dateTo"]);

type AdminRequest = Request & { adminPrincipal?: { userId: string; createdAt: Date; lastAuthenticatedAt: Date | null } };
type ListQuery = { page: number; pageSize: number; q?: string };

function sendError(res: Response, status: number, error: string, code: string) {
  res.status(status).json({ error, code });
}

/**
 * This is the only admin authorization boundary. Clerk identity is obtained
 * from authenticatedUserId; role, active state, and all authority come from
 * the database. No request header, body, or Clerk public metadata is trusted.
 */
async function requireAdmin(req: AdminRequest, res: Response, next: () => void) {
  const userId = authenticatedUserId(req);
  if (!userId) {
    sendError(res, 401, "Authentication required", "UNAUTHENTICATED");
    return;
  }
  try {
    const row = (await db.select({
      userId: adminPrincipalsTable.userId,
      createdAt: adminPrincipalsTable.createdAt,
      lastAuthenticatedAt: adminPrincipalsTable.lastAuthenticatedAt,
    }).from(adminPrincipalsTable).where(and(
      eq(adminPrincipalsTable.userId, userId),
      eq(adminPrincipalsTable.role, "ADMIN"),
      eq(adminPrincipalsTable.active, true),
    )).limit(1))[0];
    if (!row) {
      await recordDeniedAccess(userId, req);
      sendError(res, 403, "Administrator authorization required", "FORBIDDEN");
      return;
    }
    req.adminPrincipal = row;
    // This timestamp is operational authentication evidence, not client input.
    void db.update(adminPrincipalsTable)
      .set({ lastAuthenticatedAt: new Date() })
      .where(eq(adminPrincipalsTable.userId, userId))
      .execute()
      .catch(() => undefined);
    next();
  } catch {
    sendError(res, 503, "Administrator authorization is unavailable", "ADMIN_AUTH_UNAVAILABLE");
  }
}

async function recordDeniedAccess(userId: string, req: Request): Promise<void> {
  try {
    await db.insert(adminAuditLogsTable).values({
      id: randomUUID(),
      adminUserId: userId,
      action: "ADMIN_AUTHORIZATION_DENIED",
      targetType: "admin_endpoint",
      targetId: req.path.slice(0, 200),
      outcome: "DENIED",
      metadata: safeAuditMetadata("admin_endpoint", req.path, "FORBIDDEN"),
    });
  } catch {
    // Authorization must remain fail-closed even if denial evidence cannot be persisted.
  }
}

function bounded(value: unknown, max: number): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.length > max) throw new Error("invalid query");
  return value;
}

function queryObject(req: Request, allowed: Set<string>) {
  const raw = req.query as Record<string, unknown>;
  for (const key of Object.keys(raw)) {
    if (!allowed.has(key)) throw new Error("invalid query");
    if (Array.isArray(raw[key]) || (raw[key] !== undefined && typeof raw[key] !== "string")) throw new Error("invalid query");
  }
  const value: Record<string, unknown> = { ...raw };
  for (const key of ALLOWED_DATE_KEYS) {
    if (value[key] !== undefined) {
      const date = new Date(String(value[key]));
      if (Number.isNaN(date.getTime())) throw new Error("invalid query");
      value[key] = date;
    }
  }
  return value;
}

function parseQuery<T extends z.ZodType>(req: Request, schema: T, allowed: Set<string>): any {
  const value = queryObject(req, allowed);
  let parsed: Record<string, any>;
  try {
    parsed = parseUntrustedInput(schema, value) as Record<string, any>;
  } catch {
    throw new Error("invalid query");
  }
  const page = Number(parsed.page);
  const pageSize = Number(parsed.pageSize);
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new Error("invalid query");
  }
  return parsed;
}

function where(conditions: SQL[]) {
  return conditions.length ? sql`where ${sql.join(conditions, sql` and `)}` : sql``;
}

function paging(query: ListQuery) {
  return { limit: query.pageSize, offset: (query.page - 1) * query.pageSize };
}

function page<T>(items: T[], query: ListQuery, total: number) {
  return {
    items,
    page: query.page,
    pageSize: query.pageSize,
    total,
    hasNextPage: query.page * query.pageSize < total,
  };
}

function safeAuditMetadata(resourceType: string | null, resourceId: string | null, resultCode: string) {
  return {
    resourceType: resourceType?.slice(0, 80) ?? null,
    resourceId: resourceId?.slice(0, 200) ?? null,
    resultCode: resultCode.slice(0, 120),
    redacted: true,
  };
}

async function recordAccess(req: AdminRequest, resourceType: string | null = "admin_endpoint", resourceId: string | null = null) {
  const adminUserId = req.adminPrincipal?.userId;
  if (!adminUserId) return;
  await db.insert(adminAuditLogsTable).values({
    id: randomUUID(),
    adminUserId,
    action: `ADMIN_${req.method}_ACCESS`.slice(0, 80),
    targetType: resourceType,
    targetId: resourceId ?? req.path.slice(0, 200),
    outcome: "SUCCESS",
    metadata: safeAuditMetadata(resourceType, resourceId ?? req.path, "HTTP_200"),
  });
}

async function respond(req: AdminRequest, res: Response, body: unknown, resourceType?: string, resourceId?: string) {
  await recordAccess(req, resourceType, resourceId);
  res.json(body);
}

function parseFailure(res: Response) {
  sendError(res, 400, "Malformed query parameters", "INVALID_QUERY");
}

function listFailure(error: unknown, res: Response) {
  if (error instanceof Error && error.message === "invalid query") {
    parseFailure(res);
    return;
  }
  sendError(res, 503, "Administrative data is unavailable", "ADMIN_DATA_UNAVAILABLE");
}

function metric(available: boolean, value: number | null, label: string) {
  return { available, value, label };
}

router.use(requireAdmin);

router.get("/me", async (req: AdminRequest, res) => {
  try {
    const principal = req.adminPrincipal!;
    const result = GetAdminIdentityResponse.parse({
      userId: principal.userId,
      // PII is intentionally never selected or returned by admin APIs.
      role: "ADMIN",
      status: "ACTIVE",
      createdAt: principal.createdAt,
      lastAuthenticatedAt: principal.lastAuthenticatedAt,
    });
    await respond(req, res, result, "admin_identity", principal.userId);
  } catch {
    sendError(res, 503, "Administrator identity is unavailable", "ADMIN_IDENTITY_UNAVAILABLE");
  }
});

router.post("/identity/verify", async (req: AdminRequest, res) => {
  try {
    const principal = req.adminPrincipal!;
    await respond(req, res, {
      verified: true,
      userId: principal.userId,
      role: "ADMIN",
      status: "ACTIVE",
    }, "admin_identity_verification", principal.userId);
  } catch {
    sendError(res, 503, "Administrator identity verification is unavailable", "ADMIN_IDENTITY_VERIFICATION_UNAVAILABLE");
  }
});

router.get("/dashboard", async (req: AdminRequest, res) => {
  try {
    const [counts, recent] = await Promise.all([
      db.execute(sql`
        select
          (select count(*)::int from rahal_users) as users,
          (select count(*)::int from motorcycles where deleted_at is null) as motorcycles,
          (select count(*)::int from rahal_users) as garages,
          (select count(*)::int from billing_subscriptions) as subscriptions,
          (select count(*)::int from ai_credit_operations) as ai,
          (select count(*)::int from workshop_qr_credentials) as qr_issued,
          (select count(*)::int from motorcycle_passport_shares) as passport_issued
      `),
      db.execute(sql`
        select id, type, summary, occurred_at from (
          select id, 'USER' as type, 'User account activity' as summary, created_at as occurred_at from rahal_users
          union all
          select id, 'MOTORCYCLE', 'Motorcycle activity', created_at from motorcycles
          union all
          select id, 'SUBSCRIPTION', 'Subscription activity', created_at from billing_subscriptions
          union all
          select id, 'AI', 'AI task activity', created_at from ai_credit_operations
          union all
          select id, 'QR_PASSPORT', 'QR or passport activity', created_at from motorcycle_passport_shares
        ) activity order by occurred_at desc, id desc limit 50
      `),
    ]);
    const row = counts.rows[0] as Record<string, number>;
    const data = {
      metrics: {
        users: metric(true, Number(row.users), "Registered accounts"),
        motorcycles: metric(true, Number(row.motorcycles), "Active motorcycles"),
        garages: metric(true, Number(row.garages), "Account-scoped garages (one per registered account)"),
        subscriptions: metric(true, Number(row.subscriptions), "Recorded subscriptions"),
        ai: metric(true, Number(row.ai), "Recorded AI credit operations"),
        qrPassport: metric(true, Number(row.qr_issued) + Number(row.passport_issued), "Recorded QR and passport shares"),
      },
      recentActivity: recent.rows.map((item) => ({
        id: String(item.id),
        type: String(item.type),
        summary: String(item.summary),
        occurredAt: item.occurred_at,
      })),
      generatedAt: new Date(),
    };
    await respond(req, res, GetAdminDashboardResponse.parse(data));
  } catch {
    sendError(res, 503, "Dashboard data is unavailable", "ADMIN_DASHBOARD_UNAVAILABLE");
  }
});

router.get("/users", async (req: AdminRequest, res) => {
  try {
    const q = parseQuery(req, ListAdminUsersQueryParams, new Set(["q", "page", "pageSize", "status", "createdFrom", "createdTo"]));
    const conditions: SQL[] = [];
    if (q.q) conditions.push(sql`u.id ilike ${`%${q.q}%`}`);
    if (q.createdFrom) conditions.push(sql`u.created_at >= ${q.createdFrom}`);
    if (q.createdTo) conditions.push(sql`u.created_at <= ${q.createdTo}`);
    if (q.status === "DELETED") conditions.push(sql`false`);
    if (q.status === "SUSPENDED") conditions.push(sql`false`);
    const clause = where(conditions);
    const total = Number((await db.execute(sql`select count(*)::int as count from rahal_users u ${clause}`)).rows[0]?.count ?? 0);
    const rows = (await db.execute(sql`
      select u.id, u.created_at,
        (select count(*)::int from motorcycles m where m.owner_id=u.id and m.deleted_at is null) as motorcycle_count,
        1::int as garage_count,
        greatest(
          (select max(r.created_at) from rides r join motorcycles rm on rm.id=r.motorcycle_id where rm.owner_id=u.id),
          (select max(s.created_at) from sync_operations s where s.owner_id=u.id),
          (select max(a.created_at) from ai_credit_operations a where a.user_id=u.id)
        ) as last_active_at
      from rahal_users u ${clause}
      order by u.created_at desc, u.id asc
      limit ${q.pageSize} offset ${(q.page - 1) * q.pageSize}
    `)).rows;
    const items = rows.map((r) => ({
      userId: String(r.id),
      status: "ACTIVE" as const, createdAt: r.created_at, lastActiveAt: r.last_active_at,
      motorcycleCount: Number(r.motorcycle_count), garageCount: 0,
    }));
    await respond(req, res, ListAdminUsersResponse.parse(page(items, q, total)), "admin_users");
  } catch (error) {
    listFailure(error, res);
  }
});

router.get("/motorcycles", async (req: AdminRequest, res) => {
  try {
    const q = parseQuery(req, ListAdminMotorcyclesQueryParams, new Set(["q", "page", "pageSize", "manufacturer", "model", "status", "garageId"]));
    const conditions: SQL[] = [];
    if (q.q) conditions.push(sql`(m.id ilike ${`%${q.q}%`} or m.rahal_motorcycle_id ilike ${`%${q.q}%`} or m.manufacturer ilike ${`%${q.q}%`} or m.model ilike ${`%${q.q}%`} or m.owner_id ilike ${`%${q.q}%`})`);
    if (q.manufacturer) conditions.push(sql`m.manufacturer ilike ${`%${q.manufacturer}%`}`);
    if (q.model) conditions.push(sql`m.model ilike ${`%${q.model}%`}`);
    if (q.status === "DELETED") conditions.push(sql`m.deleted_at is not null`);
    else if (q.status === "ACTIVE") conditions.push(sql`m.deleted_at is null and m.status not in ('archived', 'deleted')`);
    else if (q.status === "ARCHIVED") conditions.push(sql`m.deleted_at is not null or m.status = 'archived'`);
    const clause = where(conditions);
    const total = Number((await db.execute(sql`select count(*)::int as count from motorcycles m ${clause}`)).rows[0]?.count ?? 0);
    const rows = (await db.execute(sql`
      select m.id, m.rahal_motorcycle_id, m.manufacturer, m.model, m.model_year, m.status,
             m.owner_id, m.created_at, m.updated_at, m.deleted_at
      from motorcycles m ${clause}
      order by m.created_at desc, m.id asc
      limit ${q.pageSize} offset ${(q.page - 1) * q.pageSize}
    `)).rows;
    const items = rows.map((r) => ({
      motorcycleId: String(r.id), publicId: String(r.rahal_motorcycle_id),
      manufacturer: String(r.manufacturer), model: String(r.model), modelYear: Number(r.model_year),
      status: r.deleted_at ? "DELETED" as const : r.status === "archived" ? "ARCHIVED" as const : "ACTIVE" as const,
      garageId: null, ownerUserId: r.owner_id ? String(r.owner_id) : null,
      createdAt: r.created_at, updatedAt: r.updated_at,
    }));
    await respond(req, res, ListAdminMotorcyclesResponse.parse(page(items, q, total)), "admin_motorcycles");
  } catch (error) {
    listFailure(error, res);
  }
});

router.get("/garages", async (req: AdminRequest, res) => {
  try {
    const q = parseQuery(req, ListAdminGaragesQueryParams, new Set(["q", "page", "pageSize", "status", "accessType"]));
    // There is no garage table. The existing product model is one
    // owner-scoped garage account per rahal_users row; capacity and access
    // type are derived from the authoritative entitlement/motorcycle rows.
    const conditions: SQL[] = [];
    if (q.q) conditions.push(sql`(g.garage_id ilike ${`%${q.q}%`} or coalesce(g.owner_user_id,'') ilike ${`%${q.q}%`})`);
    if (q.status) conditions.push(sql`g.status = ${q.status}`);
    if (q.accessType) conditions.push(sql`g.access_type = ${q.accessType}`);
    const clause = where(conditions);
    const source = sql`
      select u.id as garage_id, u.id as owner_user_id, 'ACTIVE'::text as status,
        case
          when coalesce(b.owned_count, 0) > 0 and coalesce(b.subscription_count, 0) > 0 then 'MIXED'
          when coalesce(b.subscription_count, 0) > 0 then 'SUBSCRIPTION_ONLY'
          else 'OWNED'
        end as access_type,
        coalesce(b.motorcycle_count, 0)::int as motorcycle_count,
        greatest(1, coalesce(e.capacity, 1))::int as capacity,
        u.created_at, null::timestamptz as updated_at
      from rahal_users u
      left join (
        select m.owner_id,
          count(*) filter (where m.deleted_at is null)::int as motorcycle_count,
          count(*) filter (where m.deleted_at is null and m.garage_access_type = 'OWNED')::int as owned_count,
          count(*) filter (where m.deleted_at is null and m.garage_access_type = 'SUBSCRIPTION_ONLY')::int as subscription_count
        from motorcycles m group by m.owner_id
      ) b on b.owner_id = u.id
      left join (
        select be.user_id,
          greatest(
            1 + coalesce(sum(be.quantity) filter (where be.kind='purchased_garage_slots' and be.status='ACTIVE'), 0),
            case when bool_or(be.kind='plus_subscription' and be.status='ACTIVE') then 5 else 1 end
          )::int as capacity
        from billing_entitlements be group by be.user_id
      ) e on e.user_id = u.id
    `;
    const total = Number((await db.execute(sql`select count(*)::int as count from (${source}) g ${clause}`)).rows[0]?.count ?? 0);
    const rows = (await db.execute(sql`
      select g.* from (${source}) g ${clause}
      order by g.created_at desc, g.garage_id asc
      limit ${q.pageSize} offset ${(q.page - 1) * q.pageSize}
    `)).rows;
    const items = rows.map((r) => ({
      garageId: String(r.garage_id), ownerUserId: String(r.owner_user_id),
      status: String(r.status) as "ACTIVE", accessType: String(r.access_type) as "OWNED",
      motorcycleCount: Number(r.motorcycle_count), capacity: Number(r.capacity),
      createdAt: r.created_at, updatedAt: r.updated_at,
    }));
    await respond(req, res, ListAdminGaragesResponse.parse(page(items, q, total)), "admin_garages");
  } catch (error) {
    listFailure(error, res);
  }
});

router.get("/subscriptions", async (req: AdminRequest, res) => {
  try {
    const q = parseQuery(req, ListAdminSubscriptionsQueryParams, new Set(["q", "page", "pageSize", "status", "provider", "plan"]));
    const conditions: SQL[] = [];
    if (q.q) conditions.push(sql`(s.id ilike ${`%${q.q}%`} or s.user_id ilike ${`%${q.q}%`} or s.product_id ilike ${`%${q.q}%`})`);
    if (q.status) conditions.push(sql`s.status = ${q.status}`);
    if (q.provider) conditions.push(sql`s.provider = ${q.provider}`);
    if (q.plan) conditions.push(sql`s.product_id ilike ${`%${q.plan}%`}`);
    const clause = where(conditions);
    const total = Number((await db.execute(sql`select count(*)::int as count from billing_subscriptions s ${clause}`)).rows[0]?.count ?? 0);
    const rows = (await db.execute(sql`
      select s.id, s.user_id, s.provider, s.product_id, s.status, s.created_at,
             s.current_period_ends_at, s.canceled_at
      from billing_subscriptions s ${clause}
      order by s.created_at desc, s.id asc
      limit ${q.pageSize} offset ${(q.page - 1) * q.pageSize}
    `)).rows;
    const items = rows.map((r) => ({
      subscriptionId: String(r.id), userId: String(r.user_id),
      provider: String(r.provider) as "apple" | "google",
      plan: String(r.product_id), status: String(r.status) as "ACTIVE",
      startedAt: r.created_at, currentPeriodEndsAt: r.current_period_ends_at, canceledAt: r.canceled_at,
    }));
    await respond(req, res, ListAdminSubscriptionsResponse.parse(page(items, q, total)), "admin_subscriptions");
  } catch (error) {
    listFailure(error, res);
  }
});

function aiTaskType(operation: unknown): "CHAT" | "IMAGE" | "DOCUMENT" | "SOUND" | "VOICE" {
  const value = String(operation).toUpperCase();
  if (value.includes("IMAGE")) return "IMAGE";
  if (value.includes("DOCUMENT")) return "DOCUMENT";
  if (value.includes("SOUND")) return "SOUND";
  if (value.includes("VOICE")) return "VOICE";
  return "CHAT";
}

function aiTaskStatus(status: unknown): "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED" | "CANCELED" {
  const value = String(status).toUpperCase();
  if (value === "COMMITTED" || value === "COMPLETED") return "COMPLETED";
  if (value === "REFUNDED" || value === "CANCELED" || value === "CANCELLED") return "CANCELED";
  if (value === "FAILED") return "FAILED";
  if (value === "RUNNING") return "RUNNING";
  return "QUEUED";
}

router.get("/ai", async (req: AdminRequest, res) => {
  try {
    const q = parseQuery(req, GetAdminAiQueryParams, new Set(["q", "page", "pageSize", "status", "taskType", "dateFrom", "dateTo"]));
    const conditions: SQL[] = [];
    if (q.q) conditions.push(sql`(a.id ilike ${`%${q.q}%`} or a.operation ilike ${`%${q.q}%`})`);
    if (q.dateFrom) conditions.push(sql`a.created_at >= ${q.dateFrom}`);
    if (q.dateTo) conditions.push(sql`a.created_at <= ${q.dateTo}`);
    if (q.status) {
      const statusMap: Record<string, string[]> = {
        QUEUED: ["RESERVED"], RUNNING: ["RUNNING"], COMPLETED: ["COMMITTED"],
        FAILED: ["FAILED"], CANCELED: ["REFUNDED", "CANCELED"],
      };
      conditions.push(sql`a.status in (${sql.join((statusMap[q.status] ?? []).map((s) => sql`${s}`), sql`, `)})`);
    }
    if (q.taskType) conditions.push(sql`upper(a.operation) like ${`%${q.taskType}%`}`);
    const clause = where(conditions);
    const total = Number((await db.execute(sql`select count(*)::int as count from ai_credit_operations a ${clause}`)).rows[0]?.count ?? 0);
    const rows = (await db.execute(sql`
      select a.id, a.operation, a.status, a.created_at, a.committed_at, a.refunded_at, a.error_code
      from ai_credit_operations a ${clause}
      order by a.created_at desc, a.id asc
      limit ${q.pageSize} offset ${(q.page - 1) * q.pageSize}
    `)).rows;
    const tasks = rows.map((r) => {
      const completedAt = r.committed_at ?? r.refunded_at ?? null;
      return {
        taskId: String(r.id), taskType: aiTaskType(r.operation), status: aiTaskStatus(r.status),
        createdAt: r.created_at, completedAt,
        durationMs: completedAt && r.created_at ? Math.max(0, new Date(String(completedAt)).getTime() - new Date(String(r.created_at)).getTime()) : null,
        errorCode: r.error_code ? String(r.error_code).slice(0, 120) : null,
      };
    });
    const aggregates = [];
    for (const [period, days] of [["DAY", 1], ["WEEK", 7], ["MONTH", 30]] as const) {
      const aggregate = (await db.execute(sql`
        select count(*)::int as request_count,
          count(*) filter (where status='COMMITTED')::int as completed_count,
          count(*) filter (where status='FAILED')::int as failed_count
        from ai_credit_operations where created_at >= now() - make_interval(days => ${days})
      `)).rows[0] as Record<string, number>;
      aggregates.push({
        available: true, period,
        requestCount: Number(aggregate.request_count),
        completedCount: Number(aggregate.completed_count),
        failedCount: Number(aggregate.failed_count),
        averageLatencyMs: null,
        generatedAt: new Date(),
      });
    }
    await respond(req, res, {
      aggregates,
      tasks: page(tasks, q, total),
    }, "admin_ai");
  } catch (error) {
    listFailure(error, res);
  }
});

router.get("/qr-passport", async (req: AdminRequest, res) => {
  try {
    const row = (await db.execute(sql`
      select
        (select count(*)::int from workshop_qr_credentials) as qr_issued,
        (select count(*)::int from workshop_qr_credentials where status='ACTIVE') as qr_active,
        (select count(*)::int from workshop_qr_credentials where status in ('REVOKED','ROTATED')) as qr_revoked,
        (select count(*)::int from motorcycle_passport_shares where revoked_at is null and (expires_at is null or expires_at > now())) as passport_active,
        (select count(*)::int from motorcycle_passport_shares where revoked_at is null and expires_at is not null and expires_at <= now()) as passport_expired,
        (select count(*)::int from motorcycle_passport_shares where revoked_at is not null) as passport_revoked
    `)).rows[0] as Record<string, number>;
    const data = {
      metrics: {
        available: true,
        qrIssued: Number(row.qr_issued), qrActive: Number(row.qr_active), qrRevoked: Number(row.qr_revoked),
        passportSharesActive: Number(row.passport_active), passportSharesExpired: Number(row.passport_expired),
        passportSharesRevoked: Number(row.passport_revoked),
      },
      generatedAt: new Date(),
    };
    await respond(req, res, GetAdminQrPassportResponse.parse(data), "admin_qr_passport");
  } catch {
    sendError(res, 503, "QR and passport metrics are unavailable", "ADMIN_QR_PASSPORT_UNAVAILABLE");
  }
});

router.get("/system-health", async (req: AdminRequest, res) => {
  const checkedAt = new Date();
  let databaseHealthy = false;
  try {
    await db.execute(sql`select 1`);
    databaseHealthy = true;
  } catch {
    databaseHealthy = false;
  }
  const data = {
    status: databaseHealthy ? "HEALTHY" as const : "UNAVAILABLE" as const,
    checkedAt,
    components: [
      { name: "API" as const, status: "HEALTHY" as const },
      { name: "DATABASE" as const, status: databaseHealthy ? "HEALTHY" as const : "UNAVAILABLE" as const },
      { name: "STORAGE" as const, status: "UNKNOWN" as const },
      { name: "AI" as const, status: "UNKNOWN" as const },
      { name: "BILLING" as const, status: "UNKNOWN" as const },
      { name: "JOBS" as const, status: "UNKNOWN" as const },
    ],
  };
  try {
    await respond(req, res, GetAdminSystemHealthResponse.parse(data), "admin_system_health");
  } catch {
    sendError(res, 503, "System health is unavailable", "ADMIN_HEALTH_UNAVAILABLE");
  }
});

router.get("/audit-logs", async (req: AdminRequest, res) => {
  try {
    const q = parseQuery(req, ListAdminAuditLogsQueryParams, new Set(["q", "page", "pageSize", "action", "resourceType", "outcome", "dateFrom", "dateTo"]));
    const conditions: SQL[] = [];
    if (q.q) conditions.push(sql`(a.action ilike ${`%${q.q}%`} or coalesce(a.target_type,'') ilike ${`%${q.q}%`} or coalesce(a.target_id,'') ilike ${`%${q.q}%`})`);
    if (q.action) conditions.push(sql`a.action ilike ${`%${q.action}%`}`);
    if (q.resourceType) conditions.push(sql`a.target_type = ${q.resourceType}`);
    if (q.outcome) conditions.push(sql`a.outcome = ${q.outcome}`);
    if (q.dateFrom) conditions.push(sql`a.created_at >= ${q.dateFrom}`);
    if (q.dateTo) conditions.push(sql`a.created_at <= ${q.dateTo}`);
    const clause = where(conditions);
    const total = Number((await db.execute(sql`select count(*)::int as count from admin_audit_logs a ${clause}`)).rows[0]?.count ?? 0);
    const rows = (await db.execute(sql`
      select a.id, a.admin_user_id, a.action, a.outcome, a.target_type, a.target_id, a.created_at,
             a.metadata->>'resultCode' as result_code,
             a.metadata->>'changedFieldCount' as changed_field_count
      from admin_audit_logs a ${clause}
      order by a.created_at desc, a.id desc
      limit ${q.pageSize} offset ${(q.page - 1) * q.pageSize}
    `)).rows;
    const items = rows.map((r) => ({
      auditId: String(r.id), actorId: r.admin_user_id ? String(r.admin_user_id) : null,
      action: String(r.action).slice(0, 80), outcome: String(r.outcome) as "SUCCESS",
      occurredAt: r.created_at,
      metadata: {
        resourceType: r.target_type ? String(r.target_type).slice(0, 80) : null,
        resourceId: r.target_id ? String(r.target_id).slice(0, 200) : null,
        resultCode: r.result_code ? String(r.result_code).slice(0, 120) : null,
        changedFieldCount: r.changed_field_count == null ? null : Number(r.changed_field_count),
        redacted: true,
      },
    }));
    await respond(req, res, ListAdminAuditLogsResponse.parse(page(items, q, total)), "admin_audit_logs");
  } catch (error) {
    listFailure(error, res);
  }
});

/** Minimal operator surface for catalog growth; all authority is database-backed. */
router.post("/catalog/configurations", async (req: AdminRequest, res) => {
  try {
    const manufacturer = typeof req.body?.manufacturer === "string" ? req.body.manufacturer.trim() : "";
    const model = typeof req.body?.model === "string" ? req.body.model.trim() : "";
    const year = req.body?.modelYear;
    const engineSize = typeof req.body?.engineSize === "string" && req.body.engineSize.trim() ? req.body.engineSize.trim() : "UNKNOWN";
    const variant = typeof req.body?.variant === "string" && req.body.variant.trim() ? req.body.variant.trim() : "UNKNOWN";
    const market = typeof req.body?.market === "string" && req.body.market.trim() ? req.body.market.trim() : "UNKNOWN";
    const language = typeof req.body?.language === "string" && req.body.language.trim() ? req.body.language.trim() : "UNKNOWN";
    if (!manufacturer || !model || !Number.isInteger(year) || year < 1885 || year > 2200) {
      sendError(res, 400, "Valid manufacturer, model and modelYear are required", "INVALID_CONFIGURATION"); return;
    }
    const normalizedKey = [manufacturer, model, year, engineSize, variant, market, language].map((v) => String(v).trim().toLocaleLowerCase()).join("|");
    const row = (await db.insert(motorcycleConfigurationsTable).values({
      id: randomUUID(), manufacturer, model, modelYear: year, engineSize, variant, market, language, normalizedKey,
      supported: req.body?.supported === true,
    }).onConflictDoNothing({ target: motorcycleConfigurationsTable.normalizedKey }).returning())[0];
    if (!row) {
      const existing = (await db.select().from(motorcycleConfigurationsTable).where(eq(motorcycleConfigurationsTable.normalizedKey, normalizedKey)).limit(1))[0];
      res.json(existing); return;
    }
    await recordAccess(req, "motorcycle_configuration", row.id);
    res.status(201).json(row);
  } catch { sendError(res, 503, "Catalog data is unavailable", "CATALOG_UNAVAILABLE"); }
});

router.patch("/catalog/configurations/:id/status", async (req: AdminRequest, res) => {
  try {
    if (typeof req.body?.supported !== "boolean") { sendError(res, 400, "supported must be boolean", "INVALID_STATUS"); return; }
    const row = (await db.update(motorcycleConfigurationsTable).set({ supported: req.body.supported, updatedAt: new Date() })
      .where(eq(motorcycleConfigurationsTable.id, String(req.params.id))).returning())[0];
    if (!row) { sendError(res, 404, "Configuration not found", "NOT_FOUND"); return; }
    await recordAccess(req, "motorcycle_configuration", row.id);
    res.json(row);
  } catch { sendError(res, 503, "Catalog data is unavailable", "CATALOG_UNAVAILABLE"); }
});

router.patch("/catalog/profiles/:id/status", async (req: AdminRequest, res) => {
  try {
    const statuses = new Set(["PENDING", "VERIFIED", "STALE", "NOT_YET_SUPPORTED"]);
    if (typeof req.body?.status !== "string" || !statuses.has(req.body.status)) { sendError(res, 400, "Invalid profile status", "INVALID_STATUS"); return; }
    const status = req.body.status;
    const row = (await db.update(motorcycleKnowledgeProfilesTable).set({
      status, verifiedAt: status === "VERIFIED" ? new Date() : null, updatedAt: new Date(),
    }).where(eq(motorcycleKnowledgeProfilesTable.id, String(req.params.id))).returning())[0];
    if (!row) { sendError(res, 404, "Knowledge profile not found", "NOT_FOUND"); return; }
    await recordAccess(req, "motorcycle_knowledge_profile", row.id);
    res.json({ ...row, facts: status === "VERIFIED" ? row.facts : {} });
  } catch { sendError(res, 503, "Knowledge profile data is unavailable", "KNOWLEDGE_UNAVAILABLE"); }
});

function goldenValid(b: any): string | null {
  if (!["MOUNTAIN_PASS","COASTAL","DESERT","SCENIC","CANYON","URBAN"].includes(b.category)) return "Invalid road category";
  if (!["EASY","MODERATE","HARD","UNKNOWN"].includes(b.difficulty)) return "Invalid difficulty";
  if (!["PAVED","UNPAVED","MIXED","TRAIL"].includes(b.roadType)) return "Invalid road type";
  if (b.roadType === "BICYCLE_ONLY" || b.motorcycleAccess === false && b.isPublished) return "Road is not motorcycle accessible";
  if (/cycle|bicycl|pedestrian|closed|restricted/i.test(`${b.legalRestrictions || ""} ${b.roadType || ""}`) && b.isPublished) return "Restricted or cycling-only roads cannot be published";
  const statuses = new Set(["DRAFT","RESEARCHED","GEOMETRY_VERIFIED","ACCESS_VERIFIED","PUBLISHED","NEEDS_REVIEW","ARCHIVED"]);
  if (!statuses.has(b.verificationStatus)) return "Invalid canonical status";
  if (!b.isPublished) return null;
  const c = b.routeGeometry?.type === "LineString" ? b.routeGeometry.coordinates : null;
  if (b.motorcycleAccess !== true || b.verificationStatus !== "PUBLISHED" || !b.verifiedAt || !String(b.verificationNotes || "").trim()) return "Independent motorcycle proof and verified review notes are required";
  if (!Array.isArray(b.sourceUrls) || !b.sourceUrls.length || !Array.isArray(b.motorcycleAccessProofUrls) || !b.motorcycleAccessProofUrls.length || !Array.isArray(b.provenance) || !b.provenance.length || !/^https?:\/\//.test(b.geometryEvidenceUrl || "")) return "Source, access proof, geometry evidence URL and provenance are required";
  if (!Array.isArray(c) || c.length < 3 || c.some((p: any) => !Array.isArray(p) || p.length !== 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1]) || p[0] < -180 || p[0] > 180 || p[1] < -90 || p[1] > 90)) return "Geometry must contain bounded coordinate pairs";
  const area = c.slice(2).some((p: any, i: number) => Math.abs((c[i + 1][0]-c[0][0])*(p[1]-c[0][1])-(c[i + 1][1]-c[0][1])*(p[0]-c[0][0])) > 1e-10);
  if (new Set(c.map((p: any) => JSON.stringify(p))).size < 3 || !area) return "Geometry must contain three non-collinear vertices";
  if (!b.startPoint || !b.endPoint || !(Number(b.routeLengthMeters) > 0) || !(Number(b.estimatedRideTimeSeconds) > 0)) return "Endpoints, distance and time are required";
  const near = (a: any, p: any) => Math.abs(Number(a?.longitude)-p[0]) < .01 && Math.abs(Number(a?.latitude)-p[1]) < .01;
  if (!near(b.startPoint,c[0]) || !near(b.endPoint,c[c.length-1])) return "Endpoints must match route vertices";
  return null;
}
function goldenJson(r: any) { return { id:r.id,nameEn:r.name_en,nameAr:r.name_ar,nameTr:r.name_tr,region:r.region,city:r.city,governorate:r.governorate,category:r.category,difficulty:r.difficulty,roadType:r.road_type,motorcycleAccess:r.motorcycle_access,startPoint:r.start_point,endPoint:r.end_point,routeGeometry:r.route_geometry,routeLengthMeters:r.route_length_meters == null ? null : Number(r.route_length_meters),estimatedRideTimeSeconds:r.estimated_ride_time_seconds,safetyNotes:r.safety_notes,legalRestrictions:r.legal_restrictions,sourceUrls:r.source_urls,sourceType:r.source_type,evidenceLevel:r.evidence_level,verificationStatus:r.verification_status,geometryEvidenceUrl:r.geometry_evidence_url,motorcycleAccessProofUrls:r.motorcycle_access_proof_urls,provenance:r.provenance,verifiedAt:r.verified_at,verificationNotes:r.verification_notes,isPublished:r.is_published,createdAt:r.created_at,updatedAt:r.updated_at}; }
class GoldenRequestError extends Error {
  constructor(public status: number, message: string, public code: string) {
    super(message);
  }
}
async function goldenTransaction(req: AdminRequest, id: string, mutate: (tx: any) => Promise<any>) {
  return db.transaction(async (tx) => {
    const result = await mutate(tx);
    const actor = req.adminPrincipal?.userId;
    if (!actor) throw new Error("missing admin actor");
    await tx.insert(adminAuditLogsTable).values({
      id: randomUUID(), adminUserId: actor, action: `ADMIN_${req.method}_GOLDEN_ROAD`,
      targetType: "golden_road", targetId: id, outcome: "SUCCESS",
      metadata: safeAuditMetadata("golden_road", id, "HTTP_200"),
    });
    return result;
  });
}
router.get("/golden-roads", async (_req, res) => {
  try { const rows=(await db.execute(sql`select * from golden_roads order by created_at desc limit 500`)).rows; res.json({ roads: rows.map(goldenJson) }); }
  catch { sendError(res,503,"Golden road data is unavailable","GOLDEN_ROADS_UNAVAILABLE"); }
});
router.post("/golden-roads", async (req: AdminRequest, res) => {
  try {
    const b={...(req.body ?? {})}, id=typeof b.id==="string" ? b.id : randomUUID();
    // A new record is always research data. Verification is a separate, audited review.
    if (b.action === "publish" || b.action === "verify" || b.verifiedAt) return sendError(res,400,"Create a research record before verification","INVALID_LIFECYCLE");
    if (!b.action && (b.isPublished === true || b.verificationStatus === "PUBLISHED")) return sendError(res,400,"Publication requires explicit publish action","INVALID_ACTION");
    if (b.action && !["review","verify","publish","unpublish","archive"].includes(b.action)) return sendError(res,400,"Unknown action","INVALID_ACTION");
    if (b.action) b.verificationStatus=({review:"NEEDS_REVIEW",verify:"ACCESS_VERIFIED",publish:"PUBLISHED",unpublish:"DRAFT",archive:"ARCHIVED"} as any)[b.action];
    if (b.action === "verify") b.verifiedAt = new Date();
    b.isPublished=b.action==="publish" ? true : b.action==="unpublish" || b.action==="archive" ? false : b.isPublished===true;
    const error=goldenValid(b);
    if (error) return sendError(res,400,error,"INVALID_GOLDEN_ROAD");
    const row=await goldenTransaction(req,id,async tx => (await tx.execute(sql`insert into golden_roads (id,name_en,name_ar,name_tr,region,city,governorate,category,difficulty,road_type,motorcycle_access,start_point,end_point,route_geometry,route_length_meters,estimated_ride_time_seconds,safety_notes,legal_restrictions,source_urls,source_type,evidence_level,verification_status,geometry_evidence_url,verified_at,verification_notes,is_published,motorcycle_access_proof_urls,provenance) values (${id},${b.nameEn},${b.nameAr},${b.nameTr},${b.region},${b.city},${b.governorate},${b.category},${b.difficulty},${b.roadType},${b.motorcycleAccess === true ? true : b.motorcycleAccess === false ? false : null},${b.startPoint == null ? null : JSON.stringify(b.startPoint)}::jsonb,${b.endPoint == null ? null : JSON.stringify(b.endPoint)}::jsonb,${b.routeGeometry == null ? null : JSON.stringify(b.routeGeometry)}::jsonb,${b.routeLengthMeters??null},${b.estimatedRideTimeSeconds??null},${b.safetyNotes??""},${b.legalRestrictions??""},${JSON.stringify(b.sourceUrls??[])}::jsonb,${b.sourceType??"UNKNOWN"},${b.evidenceLevel??"INSUFFICIENT_EVIDENCE"},${b.verificationStatus??"NEEDS_REVIEW"},${b.geometryEvidenceUrl??null},${b.verifiedAt??null},${b.verificationNotes??""},${b.isPublished===true},${JSON.stringify(b.motorcycleAccessProofUrls??[])}::jsonb,${JSON.stringify(b.provenance??[])}::jsonb) returning *`)).rows[0]);
    res.status(201).json(goldenJson(row));
  } catch { sendError(res,400,"Invalid golden road","INVALID_GOLDEN_ROAD"); }
});
router.patch("/golden-roads/:id", async (req: AdminRequest, res) => {
  try {
    const id=String(req.params.id);
    const row=await goldenTransaction(req,id,async tx => {
    const old=(await tx.execute(sql`select * from golden_roads where id=${id} for update`)).rows[0] as any;
    if (!old) throw new GoldenRequestError(404,"Golden road not found","NOT_FOUND");
    const b={...goldenJson(old),...req.body};
    // Timestamps are attestations by the server, never caller-supplied facts.
    b.verifiedAt=old.verified_at;
    if (!b.action && (b.isPublished === true || b.verificationStatus === "PUBLISHED")) throw new GoldenRequestError(400,"Publication requires explicit publish action","INVALID_ACTION");
    if (b.action === "publish" && (old.verification_status !== "ACCESS_VERIFIED" || !old.verified_at)) throw new GoldenRequestError(400,"Road must be verified before publishing","INVALID_LIFECYCLE");
    if (b.action === "publish" && Object.keys(req.body ?? {}).some(key => key !== "action")) throw new GoldenRequestError(400,"Publish the verified record without changing its evidence","INVALID_LIFECYCLE");
    if (b.action && !["review","verify","publish","unpublish","archive"].includes(b.action)) throw new GoldenRequestError(400,"Unknown action","INVALID_ACTION");
    if (!b.action && old.verification_status === "ACCESS_VERIFIED") { b.verificationStatus="NEEDS_REVIEW"; b.verifiedAt=null; }
    if (b.action) b.verificationStatus=({review:"NEEDS_REVIEW",verify:"ACCESS_VERIFIED",publish:"PUBLISHED",unpublish:"DRAFT",archive:"ARCHIVED"} as any)[b.action];
    if (b.action === "review" || b.action === "unpublish" || b.action === "archive") b.verifiedAt=null;
    if (b.action === "verify") {
      b.verifiedAt=new Date();
      const proofError=goldenValid({ ...b, verificationStatus: "PUBLISHED", isPublished: true });
      if (proofError) throw new GoldenRequestError(400,proofError,"INVALID_GOLDEN_ROAD");
    }
    b.isPublished=b.action==="publish" ? true : b.action==="unpublish" || b.action==="archive" ? false : b.isPublished===true;
    const error=goldenValid(b); if(error) throw new GoldenRequestError(400,error,"INVALID_GOLDEN_ROAD");
    const row=(await tx.execute(sql`update golden_roads set name_en=${b.nameEn},name_ar=${b.nameAr},name_tr=${b.nameTr},region=${b.region},city=${b.city},governorate=${b.governorate},category=${b.category},difficulty=${b.difficulty},road_type=${b.roadType},motorcycle_access=${b.motorcycleAccess},start_point=${b.startPoint == null ? null : JSON.stringify(b.startPoint)}::jsonb,end_point=${b.endPoint == null ? null : JSON.stringify(b.endPoint)}::jsonb,route_geometry=${b.routeGeometry == null ? null : JSON.stringify(b.routeGeometry)}::jsonb,route_length_meters=${b.routeLengthMeters},estimated_ride_time_seconds=${b.estimatedRideTimeSeconds},safety_notes=${b.safetyNotes},legal_restrictions=${b.legalRestrictions},source_urls=${JSON.stringify(b.sourceUrls??[])}::jsonb,source_type=${b.sourceType},evidence_level=${b.evidenceLevel},verification_status=${b.verificationStatus},geometry_evidence_url=${b.geometryEvidenceUrl??null},verified_at=${b.verifiedAt},verification_notes=${b.verificationNotes},is_published=${b.isPublished},motorcycle_access_proof_urls=${JSON.stringify(b.motorcycleAccessProofUrls??[])}::jsonb,provenance=${JSON.stringify(b.provenance??[])}::jsonb,updated_at=now() where id=${id} returning *`)).rows[0];
    return row;
    });
    res.json(goldenJson(row));
  } catch (error) {
    if (error instanceof GoldenRequestError) return sendError(res,error.status,error.message,error.code);
    sendError(res,400,"Invalid golden road","INVALID_GOLDEN_ROAD");
  }
});

export default router;
