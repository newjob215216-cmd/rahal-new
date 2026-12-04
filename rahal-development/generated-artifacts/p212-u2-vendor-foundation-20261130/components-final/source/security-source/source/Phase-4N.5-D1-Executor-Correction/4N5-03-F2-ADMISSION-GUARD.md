IMPLEMENTATION CORRECTION ONLY · NO NATIVE QUALIFICATION · NO ACTIVATION

# F2 post-BEGIN admission guard

The sequence in `transactionDisposition.ts` is now:

```text
phase = BEGIN_PENDING
await acknowledge(BEGIN, T)
requireLive()
outcome = ACTIVE
disposition = OWNED_ACTIVE
phase = ACTIVE_CALLBACK
invoke callback
```

The new recheck is immediately after the awaited acknowledgement and before any ACTIVE assignment or callback call. A previously latched fatal error throws into the existing infrastructure path: no callback admission, domain work, planned-abort identity or successful admission.

BEGIN remains a single command. The acknowledgement predicate—awaited result, expected single command tag, fresh public status and no fatal latch—is unchanged. Release-attempt and destructive-disposition rules remain unchanged.

This closes the reviewed source-guard omission. No native scheduling race was reproduced or claimed repaired through runtime evidence.
