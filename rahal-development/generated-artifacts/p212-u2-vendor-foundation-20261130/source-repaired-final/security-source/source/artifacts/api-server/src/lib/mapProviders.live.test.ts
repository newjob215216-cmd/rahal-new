/**
 * Bounded, opt-in provider contract checks.
 *
 * Never run this in the normal test suite: set MAP_PROVIDER_LIVE_TESTS=1 and
 * explicitly provide MAP_PHOTON_URL and MAP_VALHALLA_URL. These assertions
 * check response shape only, not route quality. Do not point them at a
 * published rider API or issue unbounded requests. A development-only Golden
 * Road fixture may be supplied with MAP_LIVE_GOLDEN_ROAD_ORIGIN and
 * MAP_LIVE_GOLDEN_ROAD_DESTINATION as "lat,lon"; it is never fetched from the
 * public Golden Roads endpoint.
 */
import { describe, expect, it } from "vitest";
import { PhotonValhallaMapProvider } from "./mapProviders";

const enabled = process.env.MAP_PROVIDER_LIVE_TESTS === "1";
const photonUrl = process.env.MAP_PHOTON_URL?.trim();
const valhallaUrl = process.env.MAP_VALHALLA_URL?.trim();
const point = (value: string | undefined) => {
  const parts = value?.split(",").map(Number);
  return parts?.length === 2 && parts.every(Number.isFinite)
    ? { latitude: parts[0], longitude: parts[1] }
    : undefined;
};
const goldenOrigin = point(process.env.MAP_LIVE_GOLDEN_ROAD_ORIGIN);
const goldenDestination = point(process.env.MAP_LIVE_GOLDEN_ROAD_DESTINATION);
const roundaboutOrigin = point(process.env.MAP_LIVE_ROUNDABOUT_ORIGIN);
const roundaboutDestination = point(process.env.MAP_LIVE_ROUNDABOUT_DESTINATION);

describe.skipIf(!enabled || !photonUrl || !valhallaUrl)("opt-in bounded Photon/Valhalla contract", () => {
  const provider = new PhotonValhallaMapProvider(fetch);
  const urban = { origin: { latitude: 31.95, longitude: 35.91 }, destination: { latitude: 31.96, longitude: 35.92 } };
  const multiTurn = { origin: { latitude: 31.953, longitude: 35.908 }, destination: { latitude: 31.963, longitude: 35.925 } };
  const intercity = { origin: { latitude: 31.95, longitude: 35.91 }, destination: { latitude: 32.08, longitude: 35.18 } };

  const assertRouteShape = (route: Awaited<ReturnType<typeof provider.route>>) => {
    expect(route.provider).toBe("valhalla");
    expect(route.distanceMeters).toBeGreaterThan(0);
    expect(route.durationSeconds).toBeGreaterThan(0);
    expect(route.coordinates.length).toBeGreaterThanOrEqual(2);
  };

  it("accepts a short urban route", async () => assertRouteShape(await provider.route(urban)));
  it("accepts a bounded longer intercity route", async () => assertRouteShape(await provider.route(intercity)));
  it("checks a distinct bounded multi-turn candidate and inspects optional maneuvers", async () => {
    const route = await provider.route(multiTurn);
    assertRouteShape(route);
    if (route.maneuvers) {
      expect(route.maneuvers.every((maneuver) =>
        maneuver.instruction.length > 0 && maneuver.lengthMeters >= 0 && maneuver.timeSeconds >= 0)).toBe(true);
    }
  });

  it("checks an explicitly supplied roundabout candidate only when configured", async () => {
    if (!roundaboutOrigin || !roundaboutDestination) return;
    const route = await provider.route({ origin: roundaboutOrigin, destination: roundaboutDestination });
    assertRouteShape(route);
    // A route response alone does not verify that a roundabout was used.
    if (route.maneuvers) expect(route.maneuvers.every((maneuver) => maneuver.instruction.length > 0)).toBe(true);
  });

  it("checks a bounded waypoint route", async () => {
    const route = await provider.route({
      origin: urban.origin,
      destination: urban.destination,
      waypoints: [{ latitude: 31.955, longitude: 35.915 }],
    });
    assertRouteShape(route);
  });

  it("checks a development-only Golden Road fixture when explicitly supplied", async () => {
    if (!goldenOrigin || !goldenDestination) return;
    assertRouteShape(await provider.route({ origin: goldenOrigin, destination: goldenDestination }));
  });

  it("checks Photon forward and multilingual search response shape", async () => {
    for (const query of ["Amman motorcycle", "دراجة نارية Amman", "motocicleta Amán"]) {
      const results = await provider.search({ query });
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeLessThanOrEqual(30);
    }
  });

  it("checks ordinary Photon geocoding separately from service search", async () => {
    const forward = await provider.forwardGeocode({ query: "Amman" });
    expect(Array.isArray(forward)).toBe(true);
    expect(forward.length).toBeLessThanOrEqual(30);
    const reverse = await provider.reverseGeocode({ point: urban.origin });
    expect(Array.isArray(reverse)).toBe(true);
    expect(reverse.length).toBeLessThanOrEqual(30);
  });

});