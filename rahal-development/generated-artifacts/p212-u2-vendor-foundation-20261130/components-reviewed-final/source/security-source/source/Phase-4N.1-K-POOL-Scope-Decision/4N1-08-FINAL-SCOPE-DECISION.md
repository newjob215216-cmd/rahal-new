SCOPE DECISION · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# Final scope decision

**B — MINIMAL TARGETED SCOPE EXPANSION IDENTIFIED**

## Decision

The smallest additional production authority is a **lease-owning D1 transaction/disposition boundary**, spanning checkout, BEGIN, callback, terminal acknowledgement and exactly-once clean release or unsafe removal.

Recommend later authorization of one application-owned executor at `lib/db/src/transactionDisposition.ts`, a narrow export from `lib/db/src/index.ts`, and integration at the five D1 transaction closures in the existing three routes. This is five prospective production files, two beyond the prior three-file implementation boundary. It is not a global DB replacement, Health executor change, pool flush, recovery framework or driver patch.

The current wrapper returns a queryable aborted client before the route can handle the error. The installed driver already exposes public transaction status, and the pool already offers error-bearing removal. Therefore the evidence establishes an absent lease-owner decision without establishing that pool/driver modifications are unavoidable. Source-supported feasibility is **not implementation approval or qualification PASS**.

## Why this outcome, not the others

* Existing scope is insufficient: changing route-level error handling cannot undo the wrapper's completed release.
* Contract clarification/exclusion does not erase the observed native failure. No legitimate broad fault exclusion has been evidenced.
* Multi-layer/vendor modification is not presently necessary on the supported public API contract. Vendor internals still require inspection and later qualification; relying on them is not the same as needing to modify them.
* Existing native evidence plus source establishes where the minimum new authority belongs. Remaining implementation and native proof obligations do not make that ownership finding unknowable.

If later design/qualification shows that a required release/finalization state cannot safely remove/account for a client using supported APIs, stop and seek broader pool scope. Do not hide that possibility behind this decision. No arbitrary no-signal timeout or universal pool safety is claimed.

## Exactly authorized next consideration — not execution

The owner may separately authorize a literal implementation design/file diff for the five-file set and its supported runtime contract. Before implementation it must resolve typed callback/Drizzle compatibility, command-correlated idle proof, failed-BEGIN accounting, terminal error precedence, release-exception ownership/accounting and actual liveness signals.

The current phase ends here. No implementation or qualification starts automatically. D1 source review A remains historical evidence for the current source, not approval of an unbuilt executor.

## Entry integrity

HEAD: `8a4a3175a17284f4c7a14ad907b5be94e9cb9fbe`. Entry working tree: clean. Tracked files: **2,771**. This is the current baseline, not the prior phase's older HEAD/count.

Before writing reports, a per-path SHA256 baseline was saved at `/tmp/phase4n1-baseline.json`: all tracked files plus files beneath `artifacts`, `lib`, `scripts`, `tests`, `docs`, `.qualification`, `.agents/memory` and existing `Phase-*` directories, excluding dependency/build/cache directories and environment files; six explicitly inspected installed files were added. The complete protected union contains **2,871** paths.

Manifest definition: sort relative paths lexicographically, concatenate `SHA256 + two spaces + path + newline`, hash the UTF-8 result. Complete protected manifest: `8c9d0ddcdcc108ac4a57d37ba7f3ef14620c999e1630a9d5b11408a14a1de04c`.

| Entry subset | Count | Manifest SHA256 |
|---|---:|---|
| Three D1 routes | 3 | `d9aee2943b35a5d56a42369dd434cc7c33a6e43f9efc319c21953aa0146a9b8a` |
| Phase 4N reports | 8 | `5547189c42f6523e3baf90b20ad0bfef92ffe2a6582dcc5116799053886f357e` |
| `lib/db/src/schema/` | 2 | `fd66be69d7cf1512ddfa50f294996c483818215c25439acba817952deda93576` |
| `lib/db/migrations/` | 83 | `97e21a5c4c4c202f3e9b23b14729d6e07c9ff63642a5d9e19ec1126b73aec2d3` |
| Tracked paths containing `health` case-insensitively, excluding `.local/`, `attached_assets/`, `.agents/` | 1,022 | `9e864baac8e1939c16e6d476367374dd7894e8793dfd3d21949e1aaa1fadd152` |
| Tracked `.md` under `docs/` or `Phase-*` | 413 | `15d126ccaeef6948fc13d0caf0fbce265e0c87eb4f18c4138f1dadf872b25cc0` |
| All existing `Phase-*` Markdown reports | 48 | `76df6ec48668cc4b0e6dd3c85b7dd34af33a10dd83d1763de6db5c19b60adf57` |
| Memory files | 14 | `3ae86f03d3e5e27c7eab58c7cfbee7c2bb031cd3c82b534ed3a0915f3ecc9f1d` |

The broad Health-name subset includes documents/tests as well as code; it is not a count of calculators. All other tracked/protected files are independently included in the complete union. Historical K-POOL reports under both `docs/` and `Phase-*` are covered; no prior report is rewritten.

### Individual D1 / native evidence report hashes

| Path (route paths under `artifacts/api-server/src/routes/`) | SHA256 |
|---|---|
| `sync.ts` | `37056b421ce5bf3f8d643e6bfd7b33d480d333858832f1dcf49a5751c924b982` |
| `ride.ts` | `68faf78f74c7474f1de050533f1317a0610906566650594a044ab6380ffaa968` |
| `garage.ts` | `7636d31763e025c217d0cfbdb7674ed3507414a28014712c927dd27ef3d6cfaa` |
| Phase 4N report 01 | `718b1d828f0d429e35fdb1912893125f0e4132b0b718412a5eace7174d230757` |
| Phase 4N report 02 | `73092c9cf171d56a2d2013e566abdd3287bf80d9b25f5f1c1c64d82227e27629` |
| Phase 4N report 03 | `98eeb2ca5d7ce03a92c616d561959f9314353c012971349042030bbcc9614823` |
| Phase 4N report 04 — K-POOL-01 | `b0c338d9462c84c76ccf3c2a766c9ad966afd4ba425ddb412db4e376596d4ccc` |
| Phase 4N report 05 | `39d3d246dbc4823d410c6621bdb10b03c454a7f61ba3000eb3521b0164cd874f` |
| Phase 4N report 06 | `79743a4d4dae374861bbfaebb6de5998685c994c723b30bb4181078a9c4c6906` |
| Phase 4N report 07 | `4eb37509f34cfd3f3bb8183a10fed52eadef9e6f5b06120457331dd1db35fa2a` |
| Phase 4N report 08 | `26a73b2788085bb031b8ae0832b1869af9ca947c01d94b3d1c04f4dcf9219dbf` |

The numbered Phase 4N filenames are the existing `4N-01-ENVIRONMENT-AND-INTEGRITY.md` through `4N-08-FINAL-D1-QUALIFICATION.md` listed in that phase's report 08. They remain intact.

### Installed source hashes

Exact package prefixes D/P/G are expanded in report 02; pg-core is under the same Drizzle package.

| Installed file | SHA256 |
|---|---|
| D `node-postgres/session.js` | `cfcc5e8c5a4a8c02603905e8fad619981af13a42e3221b58e2878be0a4058855` |
| D `pg-core/session.js` | `57c3a206e679148757e97b2d41159091b4644e5c1aafdb7c01148fa4ce3b7d17` |
| G `lib/client.js` | `86cda0e1fda47e03d27dde65f10c7b9d597f7411f77ed853c8d27d5f150978a2` |
| G `lib/connection.js` | `5c17c585f307518f8369d6162d138c58eef1309128ad2fae2d6b315c8000234e` |
| P `index.js` | `6f304776edaabde2954cbf8c4366fa6d9512bfba0e408e78cc56b3c46c69d058` |
| G `lib/query.js` | `4253bb48364243573c330a2d5827a0f306f632f84f5ac56feaa3ac83f2293001` |

The retained, separate `.qualification/phase4n/runner.cjs` hash is `1af0da520c0d8e0d2a5a6aff58336bfd626dd2d16233ace405b7025df5972efc`. It was not run or edited. Existing memory evidence-method note was read and left unchanged; no new durable decision has been owner-approved and no memory rewrite is needed.

## Exit verification

The documentary exit comparison verified all **2,871 baseline paths byte-identical**, including production source, tests, schema/migrations, protected Health, shared bootstrap, installed wrapper/pool/driver, prior reports, isolated fixture and memory. HEAD remains `8a4a3175a17284f4c7a14ad907b5be94e9cb9fbe`; tracked count remains 2,771. The complete baseline manifest and every subset above are unchanged. Exactly eight new files exist, all the requested reports; the only working-tree entry is:

```text
?? Phase-4N.1-K-POOL-Scope-Decision/
```

Filename/count and first-line banner checks succeeded. `git diff --check` was clean; no tracked changes exist. A documentary hash transcription error in this new report was identified and corrected against the recorded baseline. No previous report or existing memory note was edited.

Checks were file reads, hashes, directory inventory and git read-only inspection only. No product imports, tests, build, SQL, PostgreSQL process, qualification runner, PI case, workflow restart, deployment, push or manual commit was executed. The `/tmp` baseline is disposable integrity bookkeeping, not an additional report or qualification fixture.

## Exact eight-report package

1. `4N1-01-FAULT-MODEL-ADJUDICATION.md`
2. `4N1-02-CLIENT-LIFECYCLE-BOUNDARY.md`
3. `4N1-03-CANDIDATE-SCOPE-MATRIX.md`
4. `4N1-04-MINIMUM-SAFE-DESIGN.md`
5. `4N1-05-WRAPPER-POOL-DRIVER-ANALYSIS.md`
6. `4N1-06-RAHAL-PRINCIPLE-AND-PORTABILITY.md`
7. `4N1-07-D1-SEMANTIC-PRESERVATION.md`
8. `4N1-08-FINAL-SCOPE-DECISION.md`

All are in `Phase-4N.1-K-POOL-Scope-Decision/` and begin with the exact required banner. No ninth report, new fixture, implementation diff, test, SQL or migration is included.

## Final status — unchanged

D1 implementation = COMPLETE  
Source review = A  
K-POOL-01 = FAIL  
PI-01–PI-10 = BLOCKED  
D1 qualification = INCOMPLETE  
Activation = NOT AUTHORIZED  
Health = OPEN  
H5 = NOT AUTHORIZED

Stop after this scope decision. No implementation, new qualification, PI execution, activation, Apply to Main, push or manual commit.
