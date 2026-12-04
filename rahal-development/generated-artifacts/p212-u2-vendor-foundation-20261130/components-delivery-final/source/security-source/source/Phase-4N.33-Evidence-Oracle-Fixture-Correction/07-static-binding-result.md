# Static binding result

**STATIC_BINDING_PASS**

`static-check.cjs` uses the already installed TypeScript parser on source text. It never imports the production app, auth, DB or routes.

Verified AST structure:

- Direct app registration of pre-auth limiter, specialized transcription parser, history body parsing, unsupported content-type handler.
- Clerk invocation in an app.use arrow callback.
- Subsequent `/api` development provisioner, sensitive limiter, garage guard and actual router, in order.
- History payload error middleware after the router.
- Actual router imports and mounts for sync, ride and garage.
- Five POST registration paths, including legacy `/motorcycles/:motorcycleId/:resource`, with handler functions and D1 transaction calls.
- Legacy createRideOnce and ownedMotorcycle call presence.
- Garage guard identity resolution before owner lock, plus accessible-motorcycle call presence.

The old indexOf identity-order test now explicitly checks both indices are nonnegative. New AST checks cannot be satisfied by commented registrations. Negative mutations of identity, middleware, error middleware, mount and legacy path produce STATIC_BINDING_FAIL.

Limits: this is not whole-program control-flow equivalence, proof of actual ride resource branching, shadow-free binding/type resolution, callback execution or successful auth. A syntactically present registration could still be bypassed by logic not modeled here. The reduced bind-production helper remains deficient and untouched.

All results retain runtimeAuthorized=false and authenticatedTraversal=BLOCKED. F-01's authentication/runtime blocker is not removed.
