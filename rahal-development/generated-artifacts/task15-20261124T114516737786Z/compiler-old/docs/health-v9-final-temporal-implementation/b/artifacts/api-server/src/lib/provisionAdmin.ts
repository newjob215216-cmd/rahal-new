import { randomUUID } from "node:crypto";
import { pool } from "@workspace/db";

async function main(): Promise<void> {
  const userId = process.argv[2]?.trim();
  if (!userId || !/^user_[A-Za-z0-9]+$/.test(userId)) {
    throw new Error("Usage: pnpm --filter @workspace/api-server admin:provision -- user_<verified-clerk-user-id>");
  }

  const client = await pool.connect();
  try {
    await client.query("begin");
    const user = await client.query("select id from rahal_users where id=$1 for update", [userId]);
    if (user.rowCount !== 1) {
      throw new Error("The verified Clerk user must already exist in rahal_users");
    }
    const existing = await client.query(
      "select active from admin_principals where user_id=$1 for update",
      [userId],
    );
    await client.query(
      `insert into admin_principals (user_id, role, active)
       values ($1, 'ADMIN', true)
       on conflict (user_id) do update set role='ADMIN', active=true`,
      [userId],
    );
    await client.query(
      `insert into admin_audit_logs
       (id, admin_user_id, action, target_type, target_id, outcome, metadata)
       values ($1, $2, $3, 'admin_principal', $2, 'SUCCESS', $4::jsonb)`,
      [
        randomUUID(),
        userId,
        existing.rowCount === 1 && existing.rows[0].active
          ? "ADMIN_PRINCIPAL_CONFIRMED"
          : "ADMIN_PRINCIPAL_PROVISIONED",
        JSON.stringify({ resultCode: "TRUSTED_OPERATION", redacted: true }),
      ],
    );
    await client.query("commit");
    console.log("Administrator principal is active and the operation was audited.");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Administrator provisioning failed");
  process.exit(1);
});