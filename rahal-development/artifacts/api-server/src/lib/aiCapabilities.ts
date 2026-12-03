/**
 * Implementation capabilities, not a provider health check or a production
 * verification claim. Keep the legacy `available` bit for older clients.
 * The state conveys the verification boundary to newer clients.
 */
export const aiCapabilities = {
  text: {
    available: true,
    status: "AVAILABLE_BUT_UNVERIFIED",
    platforms: ["web", "ios", "android"],
  },
  image: {
    available: true,
    status: "AVAILABLE_BUT_UNVERIFIED",
    code: "RECEIPT_OCR",
    platforms: ["web", "ios", "android"],
  },
  vision: {
    available: true,
    status: "AVAILABLE_BUT_UNVERIFIED",
    code: "IMAGE_ANALYSIS",
    platforms: ["web", "ios", "android"],
  },
  voice: {
    available: true,
    status: "AVAILABLE_BUT_UNVERIFIED",
    code: "VOICE_TRANSCRIPTION",
    platforms: ["web", "ios", "android"],
  },
  document: {
    available: false,
    status: "NOT_AVAILABLE",
    code: "AI_DOCUMENT_UNAVAILABLE",
    platforms: [],
  },
  sound: {
    available: false,
    status: "NOT_AVAILABLE",
    code: "AI_SOUND_UNAVAILABLE",
    platforms: [],
  },
  streaming: {
    available: false,
    status: "COMING_LATER",
    code: "AI_STREAMING_NOT_IMPLEMENTED",
    platforms: [],
  },
} as const;