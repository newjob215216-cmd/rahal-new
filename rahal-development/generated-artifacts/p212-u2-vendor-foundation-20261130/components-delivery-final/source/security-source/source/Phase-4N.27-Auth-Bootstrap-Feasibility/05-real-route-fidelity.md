# Real route fidelity

The selected design can preserve the chain **conditionally**, through configuration/bootstrap rather than production code changes:

actual Clerk middleware → verified disposable session / branded req.auth → production authenticatedUserId via getAuth → production rate/access middleware → garage access guard → production router → actual callback.

It is not an already working or qualified fixture path.

## Necessary design constraints

1. Load the unchanged exported app, not separately mounted routers or copied middleware.
2. Use the real /api paths and preserve CORS, parsing, pre-auth protection, Clerk, downstream limiting and garage guard order.
3. Do not set PHASE1_TEST_AUTH_SECRET for this mode. Otherwise authenticatedUserId's signed-header branch replaces the Clerk identity, even when Clerk middleware ran.
4. Use a genuine newly issued disposable session from the dedicated environment. No reused real-user session or locally forged token.
5. Seed only a separately approved disposable database with the corresponding real disposable Clerk user ID and actual authorization/domain relationships. Current fixture seedNewOwners insists on a qualification- prefix; real issuer IDs cannot be silently renamed. This is an additional future fixture-bootstrap change, not a reason to fake user identity.
6. Keep synthetic motorcycle, operation, receipt and ownership-epoch semantics unchanged; authentication does not waive any writer contract.

All five callbacks retain their production dispatch. The garage guard is particularly relevant before legacy ride creation; its real DB owner-lock/access transaction must remain before that handler. Authentication success alone is not evidence of authorization success.

## Future evidence required, not run

Record non-secret identity provenance from actual Clerk state through access middleware to callback owner; show correct owner permitted and another disposable owner denied; show unauthenticated/invalid/expired session does not reach a successful callback. Record actual guard ordering and original error/denial envelopes, with unchanged source hashes.

These checks require separate authentication/native authorization as appropriate. No extra instrumentation or timing hook is authorized. If proving the chain cannot be done without substitution, stop as NOT CURRENTLY FEASIBLE.
