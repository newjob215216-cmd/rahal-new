---
name: Voice transcription lifecycle
description: Credit, cleanup, and UI lifecycle rules for private voice dictation.
---

Native iOS voice recording must be explicitly configured as AAC in an M4A
container and uploaded as authenticated multipart using React Native's native
file descriptor. CAF must not be forwarded to Whisper because it is not a
supported provider container.

The only voice provider path is the authenticated transcription endpoint using
the backend OpenAI key with `whisper-1` and an unconditional Arabic language
hint. Do not reintroduce a generic unavailable voice-media endpoint or
client-selected transcription locale.

Raw voice bytes stay only in bounded multipart request memory and are never
persisted. The request stores only a SHA-256-derived inline audit reference for
idempotency, so voice requests require no object-storage cleanup lifecycle.

**Why:** Native file URIs behave differently from simulator/web blobs, and
mislabeling or forwarding CAF produces provider failures. Keeping raw audio out
of persistent storage also removes deletion races and retention risk.

**How to apply:** Authenticate before bounded multipart parsing; bind the audio
hash, owner, motorcycle, and request ID atomically; refund stale reservations;
restore audio mode on every exit; cancel on auth/bike changes; and insert the
transcript into the editable draft without auto-sending.