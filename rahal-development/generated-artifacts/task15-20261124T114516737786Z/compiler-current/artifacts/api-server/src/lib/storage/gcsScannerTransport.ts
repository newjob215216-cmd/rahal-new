import https from "node:https";
import type { ClientRequest } from "node:http";

/**
 * GCS JSON API objects.insert, uploadType=media. Unlike the installed SDK's
 * Duplexify upload wrapper, this owns the actual Node request and socket.
 * No redirects, retries, resumable session or signed capability.
 */
export async function writeGcsScannerMedia(
  url: URL, authorization: Record<string, string>, bytes: Buffer, mime: string, signal: AbortSignal,
): Promise<{ generation: string }> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    let request: ClientRequest;
    let requestClosed = false;
    let socketClosed = true; // Covers cancellation before a socket is assigned.
    let responseEnded = false;
    let failed = false;
    let generation = "";
    const failure = new Error("Scanner storage write failed");
    const finish = () => {
      if (!requestClosed || !socketClosed) return;
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      if (failed || signal.aborted || !responseEnded || !generation) reject(failure);
      else resolve({ generation });
    };
    const abort = () => {
      failed = true;
      request.destroy(failure);
      // Do not reject here: authority must outlive request AND socket close.
    };
    const timer = setTimeout(abort, 10_000);
    try {
      request = https.request(url, {
        method: "POST", agent: false,
        headers: { ...authorization, "Content-Type": mime, "Content-Length": String(bytes.length), Connection: "close" },
      });
    } catch {
      clearTimeout(timer); reject(failure); return;
    }
    request.on("socket", socket => {
      socketClosed = false;
      socket.once("close", () => { socketClosed = true; finish(); });
    });
    request.on("error", () => { failed = true; });
    request.once("close", () => { requestClosed = true; finish(); });
    request.once("response", response => {
      const chunks: Buffer[] = [];
      let length = 0;
      response.on("error", abort);
      response.on("data", (chunk: Buffer) => {
        length += chunk.length;
        if (length > 64 * 1024) { abort(); return; }
        chunks.push(chunk);
      });
      response.once("end", () => {
        responseEnded = true;
        if (failed || signal.aborted || !response.complete || response.statusCode !== 200) { failed = true; return; }
        try {
          const metadata = JSON.parse(Buffer.concat(chunks).toString("utf8"));
          if (typeof metadata.generation === "string" && /^\d+$/.test(metadata.generation)) generation = metadata.generation;
          else failed = true;
        } catch { failed = true; }
      });
    });
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) abort();
    else request.end(bytes);
  });
}
