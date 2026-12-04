/** Approved Saudi biker phrases for the idle primary ride action. */
export const SAUDI_RIDE_PHRASES = [
  "ابدأ الفرة",
  "مشينا؟",
  "يلا ناخذ لفة",
  "قدام!",
  "توكلنا على الله",
  "جاهز للطلعة؟",
  "ابدأ المشوار",
  "اربط الخوذة ومشينا",
] as const;

export function createSaudiRidePhraseSession(random: () => number = Math.random) {
  const phrase = SAUDI_RIDE_PHRASES[Math.floor(random() * SAUDI_RIDE_PHRASES.length)];
  return () => phrase;
}

export function getSaudiRidePhrase(): (typeof SAUDI_RIDE_PHRASES)[number] {
  return runtimeSession();
}

// Module lifetime is the app session in Expo. Keeping this outside React
// state makes the label stable across renders while selecting anew on launch.
const runtimeSession = createSaudiRidePhraseSession();