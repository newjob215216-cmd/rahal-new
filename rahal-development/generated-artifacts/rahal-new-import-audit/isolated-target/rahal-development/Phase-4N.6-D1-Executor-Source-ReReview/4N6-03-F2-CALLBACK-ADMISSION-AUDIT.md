READ-ONLY SOURCE RE-REVIEW · NO NATIVE QUALIFICATION · NO ACTIVATION

# F2 callback-admission audit

Actual sequence in `transactionDisposition.ts:151–158`:

1. Set BEGIN_PENDING.
2. Await `acknowledge("BEGIN", "T")`.
3. Immediately call `requireLive()`.
4. Assign ACTIVE / OWNED_ACTIVE / ACTIVE_CALLBACK.
5. Invoke the callback once and observe its promise.

There is necessarily an asynchronous return from the acknowledgement function to its caller; the new check is the first statement in that resumed continuation. There is **no further asynchronous gap between the check and callback invocation**. The intervening assignments operate on lexical variables and invoke no application hooks.

If fatal state was latched after acknowledgement but before this continuation, `requireLive` throws before ACTIVE or callback admission. The outer infrastructure catch owns disposition; it does not produce a planned-abort Symbol.

The command acknowledgement still requires awaited single result, expected BEGIN tag, public T status and no fatal latch (`:135–149`). Missing capability, failed BEGIN or invalid proof never reaches admission.

No second BEGIN, route behavior change, domain validation or private driver check was introduced. This closes F2 at the requested source boundary. It is not a claim that a particular native timing race was reproduced.
