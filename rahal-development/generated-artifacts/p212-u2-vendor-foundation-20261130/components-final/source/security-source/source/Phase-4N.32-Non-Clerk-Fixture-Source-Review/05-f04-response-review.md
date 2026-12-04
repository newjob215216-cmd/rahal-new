# F-04 — response fidelity

**PASS for the supported JSON response contract.**

`response.cjs:3–8` chooses a default empty object only when the response property is absent. Explicit null reaches JSON.stringify unchanged and serializes as `"null"`. JSON.parse/deepEqual verifies exact supported JSON value preservation rather than normalizing null.

`primitive-holder.cjs:45–48` passes `serializeResponse(actor)` directly into the jsonb INSERT parameter. There is no remaining `?? {}` or `|| {}` on that response path. The earlier null-normalizing expression is gone.

Fresh pure probes confirmed null, populated object and empty array preservation. The reproduced original suite also verifies empty object, nested object, omitted default and explicit undefined rejection.

The jsonb/JSON contract already supports arrays. Non-JSON JavaScript values that fail exact JSON round-trip are rejected, not silently rewritten; this is not proof of support for arbitrary JavaScript object types.

The primitive was read but not imported/constructed/executed. No query, request, receipt row or native replay was produced. Production route-specific response handling remains unchanged and cannot be inferred from this fixture serializer PASS.
