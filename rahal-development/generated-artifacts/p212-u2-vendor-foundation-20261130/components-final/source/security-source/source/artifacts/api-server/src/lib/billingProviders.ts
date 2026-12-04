import { createHash, createPrivateKey, createPublicKey, createSign, verify as verifySignature, X509Certificate } from "node:crypto";
import { GoogleAuth, OAuth2Client } from "google-auth-library";

export type BillingProviderName = "apple" | "google";
export type BillingPurchaseType = "GARAGE_SLOT" | "PLUS_SUBSCRIPTION";

export type VerifiedBillingTransaction = {
  providerTransactionId: string;
  originalTransactionId?: string | null;
  providerEventId?: string | null;
  providerEventTime: Date;
  providerEventVersion?: number;
  providerEnvironment?: "PRODUCTION" | "SANDBOX";
  productId: string;
  purchaseType?: BillingPurchaseType;
  quantity?: number;
  status?: "ACTIVE" | "REFUNDED" | "REVOKED";
  purchasedAt?: Date;
  subscriptionId?: string | null;
  subscriptionStatus?: "ACTIVE" | "GRACE_PERIOD" | "PAST_DUE" | "CANCELED" | "EXPIRED" | "REVOKED";
  currentPeriodEndsAt?: Date | null;
  canceledAt?: Date | null;
  accountToken?: string | null;
  safeMetadata?: Record<string, unknown>;
};

export type VerifyPurchaseInput = {
  userId: string;
  purchaseToken?: string;
  transactionId?: string;
  productId?: string;
};

export type ProviderReadiness = {
  provider: BillingProviderName;
  available: boolean;
  missing: string[];
  products: { garageSlot?: string; plusSubscription?: string };
  externalSetup: string[];
};

export interface BillingProviderAdapter {
  readonly provider: BillingProviderName;
  verifyPurchase(input: VerifyPurchaseInput): Promise<VerifiedBillingTransaction>;
  restorePurchases(input: { userId: string; purchases?: VerifyPurchaseInput[] }): Promise<VerifiedBillingTransaction[]>;
  readiness?(): ProviderReadiness;
  verifyNotification?(input: { body: unknown; authorization?: string }): Promise<VerifiedBillingTransaction>;
}

const required = (name: string) => process.env[name]?.trim() || undefined;
const productMappings = {
  apple: {
    garageSlot: required("APPLE_GARAGE_SLOT_PRODUCT_ID"),
    plusSubscription: required("APPLE_PLUS_PRODUCT_ID"),
  },
  google: {
    garageSlot: required("GOOGLE_GARAGE_SLOT_PRODUCT_ID"),
    plusSubscription: required("GOOGLE_PLUS_PRODUCT_ID"),
  },
} as const;

export function configuredProductType(provider: BillingProviderName, productId: string): BillingPurchaseType | null {
  const products = productMappings[provider];
  if (productId === products.garageSlot) return "GARAGE_SLOT";
  if (productId === products.plusSubscription) return "PLUS_SUBSCRIPTION";
  return null;
}

export function billingAccountToken(userId: string) {
  const secret = required("BILLING_ACCOUNT_BINDING_SECRET");
  if (!secret) return null;
  const hex = createHash("sha256").update(`${secret}\0${userId}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function assertAccountBinding(userId: string, actual: unknown) {
  const expected = billingAccountToken(userId);
  if (!expected || typeof actual !== "string" || actual.toLowerCase() !== expected.toLowerCase()) {
    const error = new Error("Purchase is not bound to this RAHAL account");
    (error as any).code = "PURCHASE_ACCOUNT_MISMATCH";
    throw error;
  }
}

function decodePart(value: string) {
  return JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as Record<string, any>;
}

function verifyAppleJws(jws: string) {
  const parts = jws.split(".");
  if (parts.length !== 3) throw new Error("Malformed Apple signed payload");
  const header = decodePart(parts[0]);
  const certificates = Array.isArray(header.x5c) ? header.x5c : [];
  if (header.alg !== "ES256" || !certificates.length) throw new Error("Apple signed payload has no trusted certificate");
  const rootPem = required("APPLE_ROOT_CA_PEM")?.replace(/\\n/g, "\n");
  if (!rootPem) throw new BillingProviderUnavailableError("apple");
  const chain = certificates.map((certificate: string) =>
    new X509Certificate(`-----BEGIN CERTIFICATE-----\n${certificate}\n-----END CERTIFICATE-----`));
  const trustedRoot = new X509Certificate(rootPem);
  for (let index = 0; index < chain.length - 1; index++) {
    if (!chain[index].verify(chain[index + 1].publicKey)) throw new Error("Apple certificate chain is invalid");
  }
  const chainRoot = chain.at(-1)!;
  if (!chainRoot.verify(trustedRoot.publicKey) && chainRoot.fingerprint256 !== trustedRoot.fingerprint256) {
    throw new Error("Apple certificate chain is not rooted in the configured Apple CA");
  }
  const leaf = createPublicKey(chain[0].publicKey);
  const ok = verifySignature("sha256", Buffer.from(`${parts[0]}.${parts[1]}`), {
    key: leaf,
    dsaEncoding: "ieee-p1363",
  }, Buffer.from(parts[2], "base64url"));
  if (!ok) throw new Error("Apple signed payload signature is invalid");
  return decodePart(parts[1]);
}

function appleTransaction(payload: Record<string, any>, eventId?: string): VerifiedBillingTransaction {
  const productId = String(payload.productId || "");
  const type = configuredProductType("apple", productId);
  if (!type) throw new Error("Apple product is not configured");
  const bundleId = required("APPLE_BUNDLE_ID");
  if (!bundleId || payload.bundleId !== bundleId) throw new Error("Apple bundle identity does not match");
  const expiresAt = payload.expiresDate ? new Date(Number(payload.expiresDate)) : null;
  const revoked = Boolean(payload.revocationDate);
  const now = new Date();
  return {
    providerTransactionId: String(payload.transactionId),
    originalTransactionId: String(payload.originalTransactionId || payload.transactionId),
    providerEventId: eventId ?? String(payload.webOrderLineItemId || payload.transactionId),
    providerEventTime: new Date(Number(payload.signedDate || payload.purchaseDate || Date.now())),
    providerEventVersion: Number(payload.webOrderLineItemId || payload.signedDate || 0),
    providerEnvironment: payload.environment === "Sandbox" ? "SANDBOX" : "PRODUCTION",
    productId,
    purchaseType: type,
    quantity: Number(payload.quantity || 1),
    status: revoked ? "REVOKED" : "ACTIVE",
    purchasedAt: new Date(Number(payload.purchaseDate || Date.now())),
    subscriptionId: type === "PLUS_SUBSCRIPTION" ? String(payload.originalTransactionId || payload.transactionId) : null,
    subscriptionStatus: type === "PLUS_SUBSCRIPTION"
      ? revoked ? "REVOKED" : expiresAt && expiresAt <= now ? "EXPIRED" : "ACTIVE"
      : undefined,
    currentPeriodEndsAt: expiresAt,
    accountToken: payload.appAccountToken ? String(payload.appAccountToken) : null,
    safeMetadata: { environment: payload.environment, ownershipType: payload.inAppOwnershipType },
  };
}

function appleBearer() {
  const issuer = required("APPLE_ISSUER_ID");
  const keyId = required("APPLE_KEY_ID");
  const bundleId = required("APPLE_BUNDLE_ID");
  const privateKey = required("APPLE_PRIVATE_KEY")?.replace(/\\n/g, "\n");
  if (!issuer || !keyId || !bundleId || !privateKey) throw new BillingProviderUnavailableError("apple");
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "ES256", kid: keyId, typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ iss: issuer, iat: now, exp: now + 300, aud: "appstoreconnect-v1", bid: bundleId })).toString("base64url");
  const input = `${header}.${payload}`;
  const signature = createSign("sha256").update(input).end().sign({ key: createPrivateKey(privateKey), dsaEncoding: "ieee-p1363" });
  return `${input}.${signature.toString("base64url")}`;
}

class AppleBillingAdapter implements BillingProviderAdapter {
  readonly provider = "apple" as const;
  readiness(): ProviderReadiness {
    const checks = ["APPLE_ISSUER_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY", "APPLE_ROOT_CA_PEM", "APPLE_BUNDLE_ID", "APPLE_GARAGE_SLOT_PRODUCT_ID", "APPLE_PLUS_PRODUCT_ID", "BILLING_ACCOUNT_BINDING_SECRET"];
    const missing = checks.filter((name) => !required(name));
    return {
      provider: this.provider, available: missing.length === 0, missing,
      products: productMappings.apple,
      externalSetup: ["Create StoreKit products in App Store Connect", "Register the App Store Server Notifications V2 URL", "Ship an iOS development or App Store build with StoreKit capability"],
    };
  }
  async verifyPurchase(input: VerifyPurchaseInput) {
    if (!input.transactionId) throw new Error("Apple transactionId is required");
    const response = await fetch(`https://api.storekit.itunes.apple.com/inApps/v1/transactions/${encodeURIComponent(input.transactionId)}`, {
      headers: { authorization: `Bearer ${appleBearer()}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 404) {
      const sandbox = await fetch(`https://api.storekit-sandbox.itunes.apple.com/inApps/v1/transactions/${encodeURIComponent(input.transactionId)}`, {
        headers: { authorization: `Bearer ${appleBearer()}` }, signal: AbortSignal.timeout(10_000),
      });
      if (!sandbox.ok) throw new Error(`Apple verification failed (${sandbox.status})`);
      const verified = appleTransaction(verifyAppleJws(String((await sandbox.json() as any).signedTransactionInfo)));
      assertAccountBinding(input.userId, verified.accountToken);
      return verified;
    }
    if (!response.ok) throw new Error(`Apple verification failed (${response.status})`);
    const verified = appleTransaction(verifyAppleJws(String((await response.json() as any).signedTransactionInfo)));
    assertAccountBinding(input.userId, verified.accountToken);
    return verified;
  }
  async restorePurchases(input: { userId: string; purchases?: VerifyPurchaseInput[] }) {
    if (!input.purchases?.length) throw new Error("Apple restore requires current StoreKit transaction identifiers");
    return Promise.all(input.purchases.map((purchase) => this.verifyPurchase({ ...purchase, userId: input.userId })));
  }
  async verifyNotification(input: { body: unknown }) {
    const signedPayload = String((input.body as any)?.signedPayload || "");
    const envelope = verifyAppleJws(signedPayload);
    const transactionJws = envelope.data?.signedTransactionInfo;
    if (!transactionJws) throw new Error("Apple notification has no transaction");
    return appleTransaction(verifyAppleJws(String(transactionJws)), String(envelope.notificationUUID));
  }
}

async function googleAccessToken() {
  const credentials = required("GOOGLE_PLAY_SERVICE_ACCOUNT_JSON");
  if (!credentials) throw new BillingProviderUnavailableError("google");
  const auth = new GoogleAuth({
    credentials: JSON.parse(credentials),
    scopes: ["https://www.googleapis.com/auth/androidpublisher"],
  });
  return (await auth.getAccessToken()) || "";
}

async function googleGet(path: string) {
  const response = await fetch(`https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(required("GOOGLE_PLAY_PACKAGE_NAME") || "")}/${path}`, {
    headers: { authorization: `Bearer ${await googleAccessToken()}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Google Play verification failed (${response.status})`);
  return response.json() as Promise<Record<string, any>>;
}

export function googleOneTimeStatus(purchaseState: unknown): "ACTIVE" | "REVOKED" {
  const state = Number(purchaseState);
  if (state === 0) return "ACTIVE";
  if (state === 1) return "REVOKED";
  const error = new Error(state === 2 ? "Google Play purchase is pending" : "Google Play purchase state is unknown");
  (error as any).code = state === 2 ? "PURCHASE_PENDING" : "PURCHASE_NOT_VERIFIED";
  throw error;
}

export function googleSubscriptionStatus(subscriptionState: unknown) {
  switch (String(subscriptionState || "")) {
    case "SUBSCRIPTION_STATE_ACTIVE": return "ACTIVE" as const;
    case "SUBSCRIPTION_STATE_IN_GRACE_PERIOD": return "GRACE_PERIOD" as const;
    case "SUBSCRIPTION_STATE_CANCELED": return "CANCELED" as const;
    case "SUBSCRIPTION_STATE_ON_HOLD":
    case "SUBSCRIPTION_STATE_PAUSED": return "PAST_DUE" as const;
    case "SUBSCRIPTION_STATE_EXPIRED": return "EXPIRED" as const;
    case "SUBSCRIPTION_STATE_REVOKED": return "REVOKED" as const;
    case "SUBSCRIPTION_STATE_PENDING":
    case "SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED": {
      const error = new Error("Google Play subscription is pending");
      (error as any).code = "PURCHASE_PENDING";
      throw error;
    }
    default: {
      const error = new Error("Google Play subscription state is unknown");
      (error as any).code = "PURCHASE_NOT_VERIFIED";
      throw error;
    }
  }
}

function googleTokenReference(purchaseToken: string) {
  return `token-sha256:${createHash("sha256").update(purchaseToken).digest("hex")}`;
}

async function googleTransaction(
  input: VerifyPurchaseInput,
  eventId?: string,
  notificationTime?: Date,
): Promise<VerifiedBillingTransaction> {
  if (!input.purchaseToken || !input.productId) throw new Error("Google purchaseToken and productId are required");
  const type = configuredProductType("google", input.productId);
  if (!type) throw new Error("Google product is not configured");
  if (type === "GARAGE_SLOT") {
    const payload = await googleGet(`purchases/products/${encodeURIComponent(input.productId)}/tokens/${encodeURIComponent(input.purchaseToken)}`);
    if (input.userId) assertAccountBinding(input.userId, payload.obfuscatedExternalAccountId);
    const status = googleOneTimeStatus(payload.purchaseState);
    const eventTime = notificationTime ?? new Date();
    return {
      providerTransactionId: String(payload.orderId || createHash("sha256").update(input.purchaseToken).digest("hex")),
      providerEventId: eventId ?? createHash("sha256").update(JSON.stringify({
        token: googleTokenReference(input.purchaseToken), state: payload.purchaseState,
        orderId: payload.orderId, purchaseTimeMillis: payload.purchaseTimeMillis,
      })).digest("hex"),
      providerEventTime: eventTime,
      providerEventVersion: eventTime.getTime(),
      providerEnvironment: payload.purchaseType === 0 ? "SANDBOX" : "PRODUCTION",
      productId: input.productId, purchaseType: type, status,
      purchasedAt: new Date(Number(payload.purchaseTimeMillis || Date.now())),
      accountToken: payload.obfuscatedExternalAccountId,
      safeMetadata: { acknowledgementState: payload.acknowledgementState },
    };
  }
  const payload = await googleGet(`purchases/subscriptionsv2/tokens/${encodeURIComponent(input.purchaseToken)}`);
  if (input.userId) assertAccountBinding(input.userId, payload.externalAccountIdentifiers?.obfuscatedExternalAccountId);
  const line = payload.lineItems?.find((item: any) => item.productId === input.productId) ?? payload.lineItems?.[0];
  if (!line || line.productId !== input.productId) throw new Error("Google subscription product does not match");
  const status = googleSubscriptionStatus(payload.subscriptionState);
  const subscriptionId = googleTokenReference(input.purchaseToken);
  const eventTime = notificationTime ?? new Date();
  const snapshotId = createHash("sha256").update(JSON.stringify({
    subscriptionId, state: payload.subscriptionState, latestOrderId: payload.latestOrderId,
    expiryTime: line.expiryTime, autoRenewEnabled: line.autoRenewingPlan?.autoRenewEnabled,
  })).digest("hex");
  return {
    providerTransactionId: String(payload.latestOrderId || createHash("sha256").update(input.purchaseToken).digest("hex")),
    originalTransactionId: subscriptionId,
    providerEventId: eventId ?? snapshotId,
    providerEventTime: eventTime,
    providerEventVersion: eventTime.getTime(),
    providerEnvironment: payload.testPurchase ? "SANDBOX" : "PRODUCTION",
    productId: input.productId, purchaseType: type,
    status: status === "REVOKED" ? "REVOKED" : "ACTIVE",
    purchasedAt: new Date(payload.startTime || Date.now()),
    subscriptionId,
    subscriptionStatus: status,
    currentPeriodEndsAt: line.expiryTime ? new Date(line.expiryTime) : null,
    canceledAt: status === "CANCELED" ? eventTime : null,
    accountToken: payload.externalAccountIdentifiers?.obfuscatedExternalAccountId,
    safeMetadata: { acknowledgementState: payload.acknowledgementState },
  };
}

class GoogleBillingAdapter implements BillingProviderAdapter {
  readonly provider = "google" as const;
  readiness(): ProviderReadiness {
    const checks = ["GOOGLE_PLAY_SERVICE_ACCOUNT_JSON", "GOOGLE_PLAY_PACKAGE_NAME", "GOOGLE_GARAGE_SLOT_PRODUCT_ID", "GOOGLE_PLUS_PRODUCT_ID", "GOOGLE_PLAY_NOTIFICATION_AUDIENCE", "GOOGLE_PLAY_NOTIFICATION_SERVICE_ACCOUNT_EMAIL", "BILLING_ACCOUNT_BINDING_SECRET"];
    const missing = checks.filter((name) => !required(name));
    return {
      provider: this.provider, available: missing.length === 0, missing,
      products: productMappings.google,
      externalSetup: ["Create managed product and subscription in Play Console", "Grant Android Publisher access to the service account", "Configure Real-time Developer Notifications with authenticated Pub/Sub push", "Ship an Android development or Play build with Billing permission"],
    };
  }
  verifyPurchase(input: VerifyPurchaseInput) { return googleTransaction(input); }
  async restorePurchases(input: { userId: string; purchases?: VerifyPurchaseInput[] }) {
    if (!input.purchases?.length) throw new Error("Google restore requires current Play purchase tokens");
    return Promise.all(input.purchases.map((purchase) => this.verifyPurchase({ ...purchase, userId: input.userId })));
  }
  async verifyNotification(input: { body: unknown; authorization?: string }) {
    const audience = required("GOOGLE_PLAY_NOTIFICATION_AUDIENCE");
    const token = input.authorization?.replace(/^Bearer\s+/i, "");
    if (!audience || !token) throw new Error("Google notification authentication is missing");
    const ticket = await new OAuth2Client().verifyIdToken({ idToken: token, audience });
    const expectedEmail = required("GOOGLE_PLAY_NOTIFICATION_SERVICE_ACCOUNT_EMAIL");
    const identity = ticket.getPayload();
    if (!expectedEmail || identity?.email !== expectedEmail || identity.email_verified !== true) {
      throw new Error("Google notification service account is not authorized");
    }
    const message = (input.body as any)?.message;
    const eventId = String(message?.messageId || "");
    const payload = JSON.parse(Buffer.from(String(message?.data || ""), "base64").toString("utf8"));
    if (payload.packageName !== required("GOOGLE_PLAY_PACKAGE_NAME")) throw new Error("Google package identity does not match");
    const purchaseToken = payload.subscriptionNotification?.purchaseToken || payload.oneTimeProductNotification?.purchaseToken;
    const productId = payload.subscriptionNotification?.subscriptionId || payload.oneTimeProductNotification?.sku;
    const eventTime = payload.eventTimeMillis
      ? new Date(Number(payload.eventTimeMillis))
      : message?.publishTime ? new Date(message.publishTime) : new Date();
    return googleTransaction({ userId: "", purchaseToken, productId }, eventId, eventTime);
  }
}

class UnconfiguredBillingAdapter implements BillingProviderAdapter {
  constructor(public readonly provider: BillingProviderName) {}
  readiness(): ProviderReadiness {
    return { provider: this.provider, available: false, missing: ["provider adapter"], products: {}, externalSetup: [] };
  }
  async verifyPurchase(): Promise<never> { throw new BillingProviderUnavailableError(this.provider); }
  async restorePurchases(): Promise<never> { throw new BillingProviderUnavailableError(this.provider); }
}

export class BillingProviderUnavailableError extends Error {
  code = "BILLING_PROVIDER_UNAVAILABLE";
  constructor(public readonly provider: BillingProviderName) {
    super(`${provider} billing provider is not configured`);
  }
}

function configuredAdapter(provider: BillingProviderName): BillingProviderAdapter {
  const adapter = provider === "apple" ? new AppleBillingAdapter() : new GoogleBillingAdapter();
  return adapter.readiness!().available ? adapter : new UnconfiguredBillingAdapter(provider);
}

const adapters = new Map<BillingProviderName, BillingProviderAdapter>([
  ["apple", configuredAdapter("apple")],
  ["google", configuredAdapter("google")],
]);

export function setBillingProviderAdapter(provider: BillingProviderName, adapter: BillingProviderAdapter) { adapters.set(provider, adapter); }
export const setBillingProvider = setBillingProviderAdapter;
export function resetBillingProviders() {
  adapters.set("apple", configuredAdapter("apple"));
  adapters.set("google", configuredAdapter("google"));
}
export function getBillingProviderAdapter(provider: BillingProviderName) { return adapters.get(provider); }
export function billingReadiness() {
  return (["apple", "google"] as const).map((provider) => {
    const configured = provider === "apple" ? new AppleBillingAdapter() : new GoogleBillingAdapter();
    return configured.readiness!();
  });
}
export function isBillingProviderName(value: unknown): value is BillingProviderName { return value === "apple" || value === "google"; }