type Ticket = { claimId: string; uploadPath: string; expiresAt: string };
type Completed = { claimId: string; objectPath: string; expiresAt: string };

/** One authenticated server acceptance; no signed URL, completion fallback or retry. */
export async function uploadScannerMedia(
  input: { motorcycleId: string; name: string; mimeType: string; bytes: Blob },
  transport: {
    ticket: (body: { motorcycleId: string; name: string; size: number; contentType: string }, signal: AbortSignal) => Promise<Ticket>;
    put: (path: string, bytes: Blob, mime: string, signal: AbortSignal) => Promise<Completed>;
  },
): Promise<Completed> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(input.mimeType) ||
      input.bytes.size < 1 || input.bytes.size > 5 * 1024 * 1024) throw new Error("Invalid scanner media");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 35_000);
  try {
    const ticket = await transport.ticket({
      motorcycleId: input.motorcycleId, name: input.name,
      size: input.bytes.size, contentType: input.mimeType,
    }, controller.signal);
    if (!/^[a-f0-9-]{36}$/i.test(ticket.claimId) ||
        ticket.uploadPath !== `/api/storage/uploads/smart-scanner/${ticket.claimId}`) {
      throw new Error("Invalid scanner acceptance path");
    }
    const completed = await transport.put(ticket.uploadPath, input.bytes, input.mimeType, controller.signal);
    if (completed.claimId !== ticket.claimId || !/^\/objects\/uploads\/[a-zA-Z0-9-]{1,128}$/.test(completed.objectPath)) {
      throw new Error("Invalid scanner completion");
    }
    return completed;
  } finally { clearTimeout(timer); }
}
