// Vitest's query suffix creates a second instance of this exact source module.
// Keep its real exports rather than declaring the module as untyped.
declare module "*healthIntelligence?owner-local-independent" {
  export const calculateAndPersist:
    typeof import("../routes/healthIntelligence").calculateAndPersist;
}
