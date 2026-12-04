export type LocationContext = {
  label: string;
  latitude?: number;
  longitude?: number;
};

export type ResolvedLocation = LocationContext & {
  canonicalCity?: string;
  canonicalAdmin?: string;
  canonicalCountry?: string;
};

export type LiveWeather = {
  source: "OPEN_METEO";
  observedAt: string;
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  precipitationMm: number | null;
  rainMm: number | null;
  weatherCode: number | null;
  windSpeedKmh: number | null;
  windGustsKmh: number | null;
  units: {
    temperature: string;
    precipitation: string;
    wind: string;
  };
};

const MAX_LABEL = 120;
const OPEN_METEO_TIMEOUT_MS = 4500;

export function validateLocationContext(value: unknown): LocationContext | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const input = value as Record<string, unknown>;
  const label = typeof input.label === "string" ? input.label.trim() : "";
  if (!label) throw new Error("Location label is required");
  if (label.length > MAX_LABEL) throw new Error("Location label is too long");
  const latitude = input.latitude;
  const longitude = input.longitude;
  if ((latitude !== undefined && (typeof latitude !== "number" || !Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
      (longitude !== undefined && (typeof longitude !== "number" || !Number.isFinite(longitude) || longitude < -180 || longitude > 180))) {
    throw new Error("Location coordinates are invalid");
  }
  if ((latitude === undefined) !== (longitude === undefined)) throw new Error("Both location coordinates are required");
  return {
    label,
    ...(latitude === undefined ? {} : { latitude: latitude as number, longitude: longitude as number }),
  };
}

function finiteOrNull(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export async function fetchOpenMeteoCurrent(location: LocationContext, fetcher: typeof fetch = fetch): Promise<LiveWeather | null> {
  if (location.latitude === undefined || location.longitude === undefined) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OPEN_METEO_TIMEOUT_MS);
  try {
    const params = new URLSearchParams({
      latitude: String(location.latitude),
      longitude: String(location.longitude),
      current: "temperature_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m,wind_gusts_10m",
      temperature_unit: "celsius",
      wind_speed_unit: "kmh",
      precipitation_unit: "mm",
      timezone: "auto",
    });
    const response = await fetcher(`https://api.open-meteo.com/v1/forecast?${params}`, { signal: controller.signal });
    if (!response.ok) return null;
    const payload = await response.json() as Record<string, any>;
    const current = payload.current;
    if (!current || typeof current !== "object") return null;
    return {
      source: "OPEN_METEO",
      observedAt: typeof current.time === "string" ? current.time : new Date().toISOString(),
      temperatureC: finiteOrNull(current.temperature_2m),
      apparentTemperatureC: finiteOrNull(current.apparent_temperature),
      precipitationMm: finiteOrNull(current.precipitation),
      rainMm: finiteOrNull(current.rain),
      weatherCode: finiteOrNull(current.weather_code),
      windSpeedKmh: finiteOrNull(current.wind_speed_10m),
      windGustsKmh: finiteOrNull(current.wind_gusts_10m),
      units: { temperature: "°C", precipitation: "mm", wind: "km/h" },
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveOpenMeteoLocation(
  locationOrLabel: LocationContext | string,
  locale: string,
  fetcher: typeof fetch = fetch,
): Promise<ResolvedLocation | null> {
  const location: LocationContext = typeof locationOrLabel === "string"
    ? { label: locationOrLabel }
    : locationOrLabel;
  const bounded = validateLocationContext(location);
  if (!bounded) return null;
  if (bounded.latitude !== undefined && bounded.longitude !== undefined) return bounded;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OPEN_METEO_TIMEOUT_MS);
  try {
    const language = /^[a-z]{2}(?:-|$)/i.test(locale) ? locale.slice(0, 2) : "en";
    const params = new URLSearchParams({
      name: bounded.label,
      count: "5",
      language,
      format: "json",
    });
    const response = await fetcher(`https://geocoding-api.open-meteo.com/v1/search?${params}`, { signal: controller.signal });
    if (!response.ok) return null;
    const payload = await response.json() as Record<string, any>;
    const result = Array.isArray(payload.results) ? payload.results[0] : null;
    if (!result || typeof result !== "object" ||
        typeof result.latitude !== "number" || !Number.isFinite(result.latitude) ||
        result.latitude < -90 || result.latitude > 90 ||
        typeof result.longitude !== "number" || !Number.isFinite(result.longitude) ||
        result.longitude < -180 || result.longitude > 180) return null;
    return {
      ...bounded,
      latitude: result.latitude,
      longitude: result.longitude,
      ...(typeof result.name === "string" ? { canonicalCity: result.name } : {}),
      ...(typeof result.admin1 === "string" ? { canonicalAdmin: result.admin1 } : {}),
      ...(typeof result.country === "string" ? { canonicalCountry: result.country } : {}),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function weatherPromptContext(location: LocationContext, weather: LiveWeather | null) {
  const facts = weather
    ? JSON.stringify(weather)
    : "Live weather data is unavailable for this location; do not invent current conditions.";
  return `Location label: ${location.label}. Live weather context (server-fetched, source-bound): ${facts}`;
}