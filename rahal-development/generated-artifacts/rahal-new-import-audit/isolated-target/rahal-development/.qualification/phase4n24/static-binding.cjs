// Metadata only: do not import the app or any production runtime module.
module.exports = Object.freeze({
  status: 'AUTHENTICATED_TRAVERSAL_BLOCKED',
  intendedContract: Object.freeze(['Clerk', 'authentication', 'production authorization',
    'garage access', 'actual router', 'callback']),
  appSource: 'artifacts/api-server/src/app.ts',
  actualComposition: Object.freeze([
    'clerkAuthMiddleware(req, res, next)',
    'app.use("/api", provisionDevelopmentMockAccount)',
    'app.use("/api", sensitiveEndpointRateLimit)',
    'app.use("/api", garageAccessMiddleware)',
    'app.use("/api", router)',
  ]),
  identitySource: 'artifacts/api-server/src/lib/authenticatedUser.ts',
  garageGuardSource: 'artifacts/api-server/src/middlewares/garageAccess.ts',
  notes: 'Authentication state is supplied by Clerk; identity/authorization checks are also inside guards and handlers. The conceptual contract is not six separate Express middleware registrations. Non-motorcycle paths pass through the global garage guard.',
  legacyBinding: 'bind-production.ts is deficient and must not be imported/executed for qualification.',
  runtimeAuthorized: false,
});
