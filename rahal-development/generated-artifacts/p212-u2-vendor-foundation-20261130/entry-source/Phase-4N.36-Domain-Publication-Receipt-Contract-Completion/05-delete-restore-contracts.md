# Delete/restore contracts

`saved-trash.cjs` treats DELETE_SAVED and RESTORE_SAVED as distinct expected operations for an existing ride.

## Delete

Requires matching ride/motorcycle and live owned parent. An already-deleted ride is a no-op only while both Trash timestamps exist and its purge deadline remains open. The original deadline is preserved.

A new delete cannot precede ride end. A trusted event anchors deletedAt to the earlier client/server time; an old event anchors to server now. Purge is seven days later. Deletion-event insertion is expected only if its owner/ride key was absent. Mileage delta and history writes remain zero.

## Restore

Requires a deleted ride. Local deletion time comes from the deletion event if present, otherwise ride.deletedAt. Recorded restore time must be inside the local seven-day interval, with an exclusive end. Server delivery must be within seven days after ride.purgeAt. Restore clears both Trash fields, deletes an existing deletion event and requires publication. It does not reverse mileage or insert generic history.

## Coverage and limits

Independent literals cover delete, restore and duplicate delete with original deadline. Negatives include wrong identity, operation, owner, epoch, parent owner, missing projection, history/mileage insertion, publication substitution, nondeleted restore, pre-end deletion and exclusive restore deadline.

The returned receipt/publication requirements are flags, **not evidence or complete physical records**. Session SAVED preconditions, no-row deletion branches, automatic finalization composition, complete payloads and microsecond edge cases still need integration. The supported projected branch must not be described as a complete raw-ride contract.
