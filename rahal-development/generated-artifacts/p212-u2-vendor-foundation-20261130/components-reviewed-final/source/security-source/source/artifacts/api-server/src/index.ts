import app from "./app";
import { logger } from "./lib/logger";
import { purgeExpiredDeletedMotorcycles } from "./routes/garage";
import { reconcileAiMediaCleanup } from "./lib/aiMediaCleanup";
import { reconcilePrivateObjectCleanup } from "./lib/privateObjectCleanup";
import { purgeExpiredDeletedRides, reconcileExpiredRideDiscards } from "./routes/ride";
import { recoverAbandonedCredits } from "./lib/creditRecovery";
import { runAccountDeletionBatch } from "./lib/accountDeletionWorker";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});

const purgeExpiredTrash = async () => {
  try {
    const tables = await import("@workspace/db");
    const purged = await purgeExpiredDeletedMotorcycles(tables, 100);
    if (purged > 0) logger.info({ purged }, "Purged expired motorcycle trash");
  } catch (err) {
    logger.error({ err }, "Expired motorcycle trash cleanup failed");
  }
};

const purgeExpiredRideTrash = async () => {
  try {
    const purged = await purgeExpiredDeletedRides(100);
    if (purged > 0) logger.info({ purged }, "Purged expired saved Ride Trash");
  } catch (err) {
    logger.error({ err }, "Expired saved Ride Trash cleanup failed");
  }
};

const reconcileMediaCleanup = async () => {
  try {
    const tables = await import("@workspace/db");
    await reconcileAiMediaCleanup(tables, 50);
  } catch (err) {
    logger.error({ err }, "AI media cleanup reconciliation failed");
  }
};

void purgeExpiredTrash();
const trashCleanupTimer = setInterval(() => void purgeExpiredTrash(), 60 * 60 * 1000);
trashCleanupTimer.unref();
void purgeExpiredRideTrash();
const rideTrashCleanupTimer = setInterval(() => void purgeExpiredRideTrash(), 60 * 60 * 1000);
rideTrashCleanupTimer.unref();
void reconcileMediaCleanup();
const mediaCleanupTimer = setInterval(() => void reconcileMediaCleanup(), 5 * 60 * 1000);
mediaCleanupTimer.unref();

const reconcilePrivateObjects = async () => {
  try {
    const tables = await import("@workspace/db");
    const outcome = await reconcilePrivateObjectCleanup(tables.db, 50);
    if (outcome.completed || outcome.failed || outcome.terminal || outcome.skipped) {
      logger.info(outcome, "Private object cleanup reconciliation");
    }
  } catch {
    // Database/provider errors can contain query parameters or object paths.
    logger.error({ category: "CLEANUP_RECONCILIATION_FAILURE" }, "Private object cleanup reconciliation failed");
  }
};
void reconcilePrivateObjects();
const privateCleanupTimer = setInterval(() => void reconcilePrivateObjects(), 60 * 1000);
privateCleanupTimer.unref();
let sweepingAccountDeletion = false;
const accountDeletionTimer = setInterval(async () => {
  if (sweepingAccountDeletion) return;
  sweepingAccountDeletion = true;
  try { await runAccountDeletionBatch(await import("@workspace/db")); }
  catch { logger.error({ category: "ACCOUNT_DELETION_WORKER_FAILED" }, "Account deletion worker failed"); }
  finally { sweepingAccountDeletion = false; }
}, 60_000);
accountDeletionTimer.unref();
const recoverCredits = async () => {
  try { await recoverAbandonedCredits(await import("@workspace/db")); }
  catch { logger.error({ category: "CREDIT_RECOVERY_FAILED" }, "Credit recovery failed"); }
};
void recoverCredits();
const creditRecoveryTimer = setInterval(() => void recoverCredits(), 60_000);
creditRecoveryTimer.unref();
void reconcileExpiredRideDiscards().catch((err) => logger.error({ err }, "Ride discard recovery failed"));
const rideDiscardTimer = setInterval(() => void reconcileExpiredRideDiscards().catch((err) =>
  logger.error({ err }, "Ride discard sweep failed")), 1_000);
rideDiscardTimer.unref();
