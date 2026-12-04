NATIVE QUALIFICATION ONLY · CAMPAIGN STOPPED · NO ACTIVATION

# N10-F1 execution evidence

**N10-F1 = BLOCKED. One preparation/invocation attempt; zero executions of the F1 case body.**

## Exact stopping witness

```text
AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
+ actual - expected

+ '127.0.0.1/32'
- '127.0.0.1'
    at verifySession (.../.qualification/phase4n9/observer.cjs:14:10)
    at async prepareTransport (.../.qualification/phase4n9/fixture.cjs:11:20)
    at async child (.../evidence/invocation.cjs:29:15)
```

Exact unabridged stderr is retained in `evidence/N10-F1/child.stderr`. Parent failure records child exit 1/signal null before case capture. The invocation returned exit 2.

## Boundary actually reached

1. Fresh private cluster and database created.
2. Parent independently queried native identity/version/isolation.
3. Retained binding was statically built, not imported.
4. Child observer connected and ran the retained identity query.
5. Exact address comparison failed.
6. Campaign stopped; observers/processes closed and the private cluster stopped.

The native log contains CREATE DATABASE and the two identity SELECTs. There is no executor BEGIN, callback admission, advisory-lock operation, permitted fatal injection or transaction disposition.

## Required evidence unavailable—not inferred

| Required witness | Actual result |
|---|---|
| Authoritative BEGIN / admitted callback | NOT REACHED |
| Genuine pending operation and lock | NOT REACHED |
| Native fatality while callback pending | NOT REACHED |
| External callback settlement / terminal executor outcome | NOT REACHED |
| Original PoolClient, lease and transaction PID | No executor lease created |
| Removal and independent healthy next borrower | NOT REACHED |
| No unsafe client reuse | Not qualified; no product pool imported |
| Literal internal F1 notification | Not observed and not claimed |

This is not FAIL for the D1 safety contract: no such contract was exercised. It is not UNKNOWN COMMIT: no COMMIT was submitted. It is BLOCKED by the retained fixture's setup assertion.

The failed attempt is retained in full; no source correction, bypass, relaxed assertion, retry or later-case execution followed.
