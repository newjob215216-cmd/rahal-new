---
name: Frozen Node tooling
description: Native TypeScript parsing and retained declaration compatibility during isolated qualification.
---

Treat compiler module-format assumptions and older declaration packages as
separate from the approved runtime's actual exports and module detection.

**Why:** The frozen executable accepted syntax-detected ES modules and retained
SQLite aliases, while a standalone CommonJS-inferred check reported false
module-format failures. Its syntax-check flag also did not strip TypeScript.

**How to apply:** Keep the frozen runtime and package versions unchanged. Verify
actual exports, preserve the actual module strategy in source-restricted checks,
and use the runtime's TypeScript stripper plus an ESM parser for non-executing
syntax checks. Limit any newer API overload declarations to the owning boundary;
do not treat a clean scoped check as whole-project acceptance.

Strip-only entrypoints must use erasable TypeScript; a clean `noEmit` type
check does not establish this.

**Why:** A type-correct parameter property prevented the new mock suite from
loading under strip-only tooling before any test could execute.

**How to apply:** Declare class fields separately from constructor arguments,
and check newly introduced strip-only modules without loading SQLite or native
code. Preserve an initial loader failure separately from later test results.

## Compiler API package context

Keep ambient type lookup anchored to the package being checked, not merely the
shell directory or the base path used to parse its configuration.

**Why:** Calling the same TypeScript program from the workspace root rather than
the API package produced a missing Node type library and incompatible augmented
HTTP request types despite unchanged source. Parsing relative paths correctly
did not, by itself, preserve the ambient declaration context.

**How to apply:** Make the compiler host's package context explicit and include
a root-invocation regression. Preserve the failed diagnostic receipt rather
than misclassifying this harness-context failure as a product defect.

## Precise coverage and absence claims

Do not assume an uncalled module appears in V8 precise coverage, or treat its
absence as proof that a sensitive function ran or did not run.

**Why:** The approved runtime omitted a wholly uncalled module; one controlled
negative witness made its real function counter observable.

**How to apply:** Calibrate with a known, harmless actual call and require the
exact total counter. Combine that observation with source-order evidence;
never mock admission success or start a protected actor merely to observe refusal.

## Test filters are not execution isolation

Keep filesystem-only/source-only checks in entrypoints that do not import a
SQLite or actor harness at module scope; a test-name filter is not sufficient.

**Why:** The maintained physical fixture suite imports SQLite and validates its
private runtime environment before any filtered test body can run. Selecting a
test by name would still cross that initialization boundary.

**How to apply:** Compile the connected database harness without executing it
when SQLite opens are forbidden. Run separate filesystem-only negative controls
and label static wiring evidence separately from deferred database-path tests.

## TAP comments and structured evidence

Treat JSON printed through the TAP reporter as reporter-encoded text, not raw
JSON. Preserve the raw TAP and prefer independent JSONL for detailed evidence.

**Why:** The frozen reporter doubles backslashes in comment data. Nested,
quoted fixture event identifiers caused evidence extraction to fail even
though the complete test file passed.

**How to apply:** Decode exactly the TAP escape layer before JSON parsing, and
cross-check the extracted records against independent SQL/row logs. An
extraction failure is not a failing application test and does not justify
rerunning an unchanged successful suite.

## Native flags versus JavaScript APIs

Do not assume a Linux flag is exposed by Node's JavaScript filesystem API.
An absent constant in a bitwise expression silently becomes zero.

**Why:** A native-header assumption concealed an unsupported JavaScript flag;
the owning declaration context caught it without requiring runtime admission.

**How to apply:** Use the pinned runtime's supported public API without casts
or invented constants. Keep actual inherited-descriptor and close-on-exec
evidence separate from a clean compilation or a successful ordinary file open.

## Literal test selectors must exist

Validate literal test-file arguments before invoking the installed tooling
runtime, and reconcile the actual TAP file/case coverage afterward.

**Why:** The installed Node test runner ignored nonexistent selectors alongside
valid files and returned success for the subset it actually ran. Exit zero was
not evidence that every requested file executed.

**How to apply:** Check each literal selector with a file-existence assertion;
preserve selector mistakes separately and run only the omitted valid inputs.
Never report the intended count as the observed count.
