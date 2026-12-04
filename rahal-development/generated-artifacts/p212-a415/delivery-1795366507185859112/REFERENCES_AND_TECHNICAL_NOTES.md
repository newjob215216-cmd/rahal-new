# A40.14 — References and technical notes

## A40.13 source facts

These points come from the inspected source archive, not general inference:

- `inspectionGuardianA27.node.c` creates an `AF_UNIX` `SOCK_SEQPACKET` socketpair and gives the Owner child descriptor 20 across exec.
- `guardianRegistrationA413.node.h` declares but does not define `rahal_guardian_transport_bind413`.
- `inspectionGuardianA27.node.c` blocks startup when `r40_evaluate()` rejects the incomplete `production_manifest40()`.
- The `A403_PRELEASE_SOURCE_CONTROL` handler explicitly responds `A39_ENGINE_REFUSED`.
- `privateConnectionA29.node.ts` unconditionally calls `throwBeforeOpening29()`.
- `sqlite.node.ts` unconditionally calls `requireV2OpeningPrerequisites()`.
- The backup caller in `storeOwnership.node.ts` is described as qualification ownership, not the application Inspector.
- The A40.13 matrices report incomplete categories, incomplete resource accounting, no authenticated positive registration and no actual Owner open.

## SQLite

Official SQLite URI documentation:
https://www.sqlite.org/uri.html

The `vfs=NAME` URI parameter selects a VFS that has already been registered. An unknown VFS causes open failure.

Official SQLite loadable-extension documentation:
https://www.sqlite.org/loadext.html

`SQLITE_OK_LOAD_PERMANENTLY` keeps a loadable extension resident after the loading connection closes. It does not automatically select that VFS for future database connections. A later connection still needs the explicit VFS selection.

SQLite VFS overview:
https://www.sqlite.org/vfs.html

## Node.js

Node v26.13.1 `node:sqlite` documentation:
https://beta.docs.nodejs.org/sqlite/backup

The `sqlite.backup(sourceDb, path, options)` API accepts a destination path. The implementation must verify how the exact retained Node v26.13.0 source opens that destination path and how URI handling is enabled. Public API acceptance of a string/URL is not itself proof that the destination used the intended VFS.

Node source documentation:
https://github.com/nodejs/node/blob/main/doc/api/sqlite.md

## Linux transport

Linux `unix(7)`:
https://man7.org/linux/man-pages/man7/unix.7.html

Linux Unix-domain sockets support `SO_PEERCRED`, ancillary descriptor passing and `SOCK_SEQPACKET` message boundaries. The RAHAL implementation must still authenticate the particular inherited channel, actor and namespace; socket type alone is not authority.

## Replit

Replit current Agent mode help:
https://replit-help.replit.app/help/answers/which-mode-is-the-most-capable

The Oct 23, 2026 entry identifies Max as the most capable paid mode for demanding and complex work.

Task Board documentation:
https://docs.replit.com/references/agent/task-board

Each Task Board task runs in an isolated project copy. Changes are not applied to the main project until applied by the user. For tightly coupled Guardian/VFS/Owner files, one primary Agent Build task is safer than parallel tasks that create conflicting branches of the same implementation.
