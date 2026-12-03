---
name: Native private upload MIME
description: Diagnosis and boundary for mobile private-photo completion conflicts.
---

In a real iOS Garage photo session, multiple uploaded objects had exactly the claimed byte size but no provider content type. Upload completion returned a metadata-mismatch 409 before photo attachment; no photo revision changed. A 409 alone cannot be interpreted as a stale motorcycle revision. Keep exact size/MIME verification and only label the explicit revision-conflict code as another-device editing.

**Why:** React Native's JavaScript Blob/fetch signed PUT supplied a MIME header in code, yet the storage provider's metadata omitted it. The UI mistook a private upload claim failure for a motorcycle CAS failure. Weakening completion validation would conceal the corrupt metadata rather than repair the transfer.

**How to apply:** For native picker files, upload from the local file through a native binary PUT with an explicit Content-Type, and preserve the web Blob path separately. Native photo upload must use verified local-file size instead of fetching a Blob just to derive size: even materialized file:// URIs can fail JavaScript fetch on Android before the PUT. If changing photo transfer or its error display, verify provider metadata, completion, and the photo attach boundary independently; keep stale-write and private-object checks intact.

Android picker `content://` images may not be readable by JavaScript `fetch(uri).blob()`. Materialize the provider-backed image to an app-owned file before native upload, including deferred/offline upload paths; avoid a Blob read on the native photo path altogether. Preserve trustworthy picker filename, size, and MIME metadata through replay; reject unknown or unsupported image types instead of labeling unconverted bytes as JPEG.

**Why:** Preparing the URI only at the final PUT leaves earlier Blob reads able to fail first. Guessing JPEG for opaque content URIs can make storage metadata appear valid while image bytes are not JPEG.

**How to apply:** Trace both immediate and queued photo paths from picker to preparation, signed upload, completion, and revision-bound attachment. Validate the prepared file, clean temporary copies, and never weaken owner claims or CAS to accommodate transfer errors.