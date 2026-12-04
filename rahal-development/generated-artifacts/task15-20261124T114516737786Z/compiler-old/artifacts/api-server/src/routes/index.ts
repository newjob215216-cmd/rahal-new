import { Router, type IRouter } from "express";
import healthRouter from "./health";
import accountRouter from "./account";
import aiRouter from "./ai";
import { aiTruthBoundary } from "../middlewares/aiTruthBoundary";
import mapRouter from "./map";
import garageRouter from "./garage";
import storageRouter from "./storage";
import syncRouter from "./sync";
import ownershipRouter from "./ownership";
import manufacturerKnowledgeRouter from "./manufacturerKnowledge";
import maintenanceRouter from "./maintenance";
import historyRouter from "./history";
import healthIntelligenceRouter from "./healthIntelligence";
import passportRouter from "./passport";
import saleListingRouter from "./saleListing";
import workshopsRouter from "./workshops";
import billingRouter from "./billing";
import aiMediaRouter from "./aiMedia";
import aiReceiptRouter from "./aiReceipt";
import scannerConsentRouter from "./scannerConsent";
import scannerUploadRouter from "./scannerUpload";
import adminRouter from "./admin";
import motorcycleCatalogRouter from "./motorcycleCatalog";
import goldenRoadsRouter from "./goldenRoads";
import rideRouter from "./ride";
import componentsRouter from "./components";
import { authenticatedUserId } from "../lib/authenticatedUser";
import { hasForbiddenHealthEligibilityInput } from "../lib/healthEligibility";
import { rejectOdometerAuthorityInput } from "../lib/odometerAuthority";

const router: IRouter = Router();

router.use(healthRouter);
router.use(accountRouter);
router.use("/ai", aiTruthBoundary);
router.use(aiRouter);
router.use(scannerConsentRouter);
router.use(scannerUploadRouter);
router.use(aiReceiptRouter);
router.use(aiMediaRouter);
router.use(mapRouter);
router.use(ownershipRouter);
router.use(manufacturerKnowledgeRouter);
router.use(motorcycleCatalogRouter);
router.use(goldenRoadsRouter);
router.use(maintenanceRouter);
router.use(historyRouter);
// Guard only new semantic authority attempts; frozen V9 implementation,
// ordinary recalculation, rate limits and saved outputs are untouched.
router.post("/motorcycles/:motorcycleId/health/recalculate", (req, res, next) => {
  if (authenticatedUserId(req) && hasForbiddenHealthEligibilityInput(req.body) &&
    rejectOdometerAuthorityInput(req.body, res)) return;
  next();
});
router.use(healthIntelligenceRouter);
router.use(passportRouter);
router.use(saleListingRouter);
router.use(workshopsRouter);
router.use(billingRouter);
router.use(componentsRouter);
router.use(garageRouter);
router.use(storageRouter);
router.use(syncRouter);
router.use(rideRouter);
router.use("/admin", adminRouter);

export default router;
