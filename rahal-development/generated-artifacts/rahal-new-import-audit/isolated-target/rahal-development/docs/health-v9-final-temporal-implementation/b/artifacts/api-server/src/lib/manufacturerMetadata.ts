/**
 * Structured manufacturer metadata is deliberately kept separate from AI and
 * catalog records. Unknown manufacturers remain UNKNOWN rather than being
 * guessed from a name.
 */
export type ManufacturerMetadata = {
  countryCode: string;
  countryName: string;
  flag: string;
};

const metadata: Record<string, ManufacturerMetadata> = {
  aprilia: { countryCode: "IT", countryName: "Italy", flag: "🇮🇹" },
  benelli: { countryCode: "IT", countryName: "Italy", flag: "🇮🇹" },
  bmw: { countryCode: "DE", countryName: "Germany", flag: "🇩🇪" },
  "bmw motorrad": { countryCode: "DE", countryName: "Germany", flag: "🇩🇪" },
  "cf moto": { countryCode: "CN", countryName: "China", flag: "🇨🇳" },
  cfmoto: { countryCode: "CN", countryName: "China", flag: "🇨🇳" },
  ducati: { countryCode: "IT", countryName: "Italy", flag: "🇮🇹" },
  gasgas: { countryCode: "ES", countryName: "Spain", flag: "🇪🇸" },
  harley: { countryCode: "US", countryName: "United States", flag: "🇺🇸" },
  "harley-davidson": { countryCode: "US", countryName: "United States", flag: "🇺🇸" },
  honda: { countryCode: "JP", countryName: "Japan", flag: "🇯🇵" },
  husqvarna: { countryCode: "SE", countryName: "Sweden", flag: "🇸🇪" },
  indian: { countryCode: "US", countryName: "United States", flag: "🇺🇸" },
  "indian motorcycle": { countryCode: "US", countryName: "United States", flag: "🇺🇸" },
  kawasaki: { countryCode: "JP", countryName: "Japan", flag: "🇯🇵" },
  keeway: { countryCode: "HU", countryName: "Hungary", flag: "🇭🇺" },
  ktm: { countryCode: "AT", countryName: "Austria", flag: "🇦🇹" },
  kymco: { countryCode: "TW", countryName: "Taiwan", flag: "🇹🇼" },
  "mv agusta": { countryCode: "IT", countryName: "Italy", flag: "🇮🇹" },
  piaggio: { countryCode: "IT", countryName: "Italy", flag: "🇮🇹" },
  qjmotor: { countryCode: "CN", countryName: "China", flag: "🇨🇳" },
  "royal enfield": { countryCode: "IN", countryName: "India", flag: "🇮🇳" },
  sherco: { countryCode: "FR", countryName: "France", flag: "🇫🇷" },
  suzuki: { countryCode: "JP", countryName: "Japan", flag: "🇯🇵" },
  sym: { countryCode: "TW", countryName: "Taiwan", flag: "🇹🇼" },
  triumph: { countryCode: "GB", countryName: "United Kingdom", flag: "🇬🇧" },
  tvs: { countryCode: "IN", countryName: "India", flag: "🇮🇳" },
  vespa: { countryCode: "IT", countryName: "Italy", flag: "🇮🇹" },
  voge: { countryCode: "CN", countryName: "China", flag: "🇨🇳" },
  yamaha: { countryCode: "JP", countryName: "Japan", flag: "🇯🇵" },
  zontes: { countryCode: "CN", countryName: "China", flag: "🇨🇳" },
};

export function manufacturerMetadata(manufacturer: string): ManufacturerMetadata | null {
  const normalized = manufacturer.trim().toLocaleLowerCase().replace(/\s+/g, " ");
  return metadata[normalized] ?? null;
}