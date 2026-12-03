# RAHAL production billing readiness

## Authority and product contract

The API is the only entitlement authority. Native clients submit opaque StoreKit transaction IDs or Google Play purchase tokens; they never submit capacity, plan, status, expiry, or refund claims. The API verifies the purchase directly with the configured store, persists the provider lineage, and derives garage and premium access.

The pricing model is unchanged:

- Every account has one permanent garage slot.
- `APPLE_GARAGE_SLOT_PRODUCT_ID` and `GOOGLE_GARAGE_SLOT_PRODUCT_ID` map to one permanent garage slot.
- `APPLE_PLUS_PRODUCT_ID` and `GOOGLE_PLUS_PRODUCT_ID` map to Plus, with capacity up to five and the existing premium features.
- A permanent purchase is independent from Plus. Billing transitions lock access only; they never delete, detach, transfer, or rewrite motorcycle history.

Purchases are account-bound. The API derives a stable UUID-shaped token from `BILLING_ACCOUNT_BINDING_SECRET` and the authenticated account. StoreKit receives it as `appAccountToken`; Google Play receives it as `obfuscatedAccountId`. Verification fails if the provider record does not contain the expected token. A provider transaction or subscription lineage can be associated with only one RAHAL account.

## Required API configuration

### Apple

- `APPLE_ISSUER_ID`
- `APPLE_KEY_ID`
- `APPLE_PRIVATE_KEY`
- `APPLE_ROOT_CA_PEM` (current Apple root CA used to validate the JWS certificate chain)
- `APPLE_BUNDLE_ID` (`com.rahal.app` for the current native app identity)
- `APPLE_GARAGE_SLOT_PRODUCT_ID`
- `APPLE_PLUS_PRODUCT_ID`
- `BILLING_ACCOUNT_BINDING_SECRET`

App Store Connect must contain both products, the subscription must be in the intended subscription group, agreements/tax/banking must be active, and App Store Server Notifications V2 must target `/api/billing/notifications/apple`.

### Google Play

- `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`
- `GOOGLE_PLAY_PACKAGE_NAME` (`com.rahal.app` for the current native app identity)
- `GOOGLE_GARAGE_SLOT_PRODUCT_ID`
- `GOOGLE_PLUS_PRODUCT_ID`
- `GOOGLE_PLAY_NOTIFICATION_AUDIENCE`
- `GOOGLE_PLAY_NOTIFICATION_SERVICE_ACCOUNT_EMAIL`
- `BILLING_ACCOUNT_BINDING_SECRET`

The service account must have Android Publisher access. Play Console must contain the managed product and subscription/base plan. Real-time Developer Notifications must publish to a Pub/Sub push subscription targeting `/api/billing/notifications/google`, with OIDC enabled using the exact configured service-account email and audience.

`GET /api/billing/readiness` reports missing configuration and external setup without exposing secret values. Purchase and notification routes remain fail-closed when configuration is incomplete.

## Native release requirements

- `expo-iap` is a native module. Purchases do not run in the web preview or standard Expo Go.
- Produce signed iOS and Android development builds, then test with App Store sandbox users and Play license testers on physical devices.
- Confirm each product ID returned by readiness exactly matches the product loaded by the native store.
- Confirm purchase, repeat delivery, restore, renewal, paid-through cancellation, expiration, refund/revocation, and account mismatch.
- Confirm notifications receive HTTP 202 for accepted, duplicate, and stale deliveries. HTTP 401 means authentication/signature failure; HTTP 409 means the authenticated app sync has not associated that store lineage yet and the provider should retry.
- Confirm an expired Plus account retains every motorcycle and related record, selects an accessible motorcycle, and restores access after renewal.

## Sandbox status

Automated fixtures cover the provider-neutral ledger and lifecycle behavior. Live StoreKit and Play sandbox execution is blocked until the external products, credentials, notification destinations, signed development builds, sandbox accounts/license testers, and physical release devices above are configured. Missing setup is reported as a release requirement; the application does not simulate success.