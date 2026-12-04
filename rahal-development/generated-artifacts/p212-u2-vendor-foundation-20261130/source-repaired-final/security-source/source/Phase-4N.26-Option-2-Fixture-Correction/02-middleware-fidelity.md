# Middleware fidelity — F-01 blocked

Production app.ts:181–211 constructs and invokes Clerk middleware. Its skips apply to public reads and isDevelopmentMockRequest, not PHASE1_TEST_AUTH_SECRET.

developmentMockAuth.ts:8–14 permits the development mock only in NODE_ENV=development. The qualification binding requires NODE_ENV=test. Switching modes and using the development mock would substitute identity and invoke account provisioning; it is not an acceptable correction.

authenticatedUser.ts:13–22 validates signed test headers later, inside handler identity resolution. It does not exempt the request from the earlier app-level Clerk middleware.

Installed @clerk/express/dist/index.js authenticateRequest resolves publishableKey/secretKey and delegates to real Clerk authentication. Installed @clerk/backend 3.16.13 dist/index.js:6383–6385 initializes the publishable key using assertValidPublishableKey; lines 3957–3958 parse it fatally. No keys were accessed.

Missing dependency: an approved disposable Clerk key/authentication configuration and its permitted external-service boundary, incorporated into the private child-environment bootstrap. The existing fixture README permits disposable test authentication, but does not define this real middleware dependency.

Import-time construction and request-time authentication are distinct. Static source inspection establishes the missing request-path prerequisite; it does **not** establish an import failure. Production app was not imported, and no authentication/network request was made.

The intended eventual binding must retain app.ts:214–219, including garageAccessMiddleware before the real router. No reduced replacement was built. The existing deficient binding remains unchanged and must not be used for qualification.
