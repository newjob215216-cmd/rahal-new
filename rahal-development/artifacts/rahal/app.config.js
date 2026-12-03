const googleMapsWebApiKey =
  process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY ??
  process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

const nativeBuildProfile = process.env.RAHAL_NATIVE_PROFILE ?? "google-default";
if (nativeBuildProfile !== "google-default" && nativeBuildProfile !== "maplibre-beta") {
  throw new Error(`Unsupported RAHAL_NATIVE_PROFILE: ${nativeBuildProfile}`);
}
const isMapLibreBetaNativeProfile = nativeBuildProfile === "maplibre-beta";
const GOOGLE_NAVIGATION_PACKAGE = "@googlemaps/react-native-navigation-sdk";
const { withSettingsGradle } = require("expo/config-plugins");

const standaloneEnvironments = {
  "preview-maplibre-beta": "preview",
  "production-maplibre": "production",
};

function validateStandaloneEnvironment(profile, environment) {
  if (process.env.EXPO_PUBLIC_APP_ENV !== environment) {
    throw new Error(`EXPO_PUBLIC_APP_ENV must be ${environment} for the ${profile} profile.`);
  }
  const rawApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  let apiUrl;
  try {
    apiUrl = new URL(rawApiUrl ?? "");
  } catch {
    // The validation below reports only the variable name, never its value.
  }
  const forbiddenHost = apiUrl && (
    /^(localhost|[^.]+\.localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0|\[?::1\]?)$/i.test(apiUrl.hostname) ||
    apiUrl.hostname.toLowerCase().endsWith(".replit.dev") ||
    apiUrl.hostname.toLowerCase().includes(".expo.")
  );
  if (
    !apiUrl ||
    rawApiUrl !== apiUrl.origin ||
    apiUrl.protocol !== "https:" ||
    forbiddenHost
  ) {
    throw new Error("EXPO_PUBLIC_API_URL must be an explicit stable HTTPS API origin for the standalone APK.");
  }

  const expectedClerkPrefix = environment === "production" ? "pk_live_" : "pk_test_";
  if (!new RegExp(`^${expectedClerkPrefix}[A-Za-z0-9_-]+$`).test(process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "")) {
    throw new Error(`EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY must be the ${environment} Clerk publishable key.`);
  }

  const rawProxyUrl = process.env.EXPO_PUBLIC_CLERK_PROXY_URL?.trim();
  let proxyUrl;
  try {
    proxyUrl = new URL(rawProxyUrl ?? "");
  } catch {
    // The validation below reports only the variable name, never its value.
  }
  if (
    !proxyUrl ||
    proxyUrl.protocol !== "https:" ||
    proxyUrl.origin !== apiUrl.origin ||
    proxyUrl.pathname.replace(/\/+$/, "") !== "/api/__clerk" ||
    proxyUrl.search ||
    proxyUrl.hash
  ) {
    throw new Error("EXPO_PUBLIC_CLERK_PROXY_URL must use the selected API origin and /api/__clerk endpoint.");
  }

  const rawWebOrigin = process.env.EXPO_PUBLIC_WEB_ORIGIN?.trim();
  let webOrigin;
  try {
    webOrigin = new URL(rawWebOrigin ?? "");
  } catch {
    // The validation below reports only the variable name, never its value.
  }
  if (
    !webOrigin ||
    webOrigin.protocol !== "https:" ||
    rawWebOrigin !== webOrigin.origin
  ) {
    throw new Error("EXPO_PUBLIC_WEB_ORIGIN must be an explicit HTTPS web origin.");
  }

  if (nativeBuildProfile !== "maplibre-beta" || process.env.EXPO_PUBLIC_MAP_STACK !== "beta") {
    throw new Error(`${profile} must use the existing MapLibre beta native profile.`);
  }
}

const standaloneEnvironment = standaloneEnvironments[process.env.EAS_BUILD_PROFILE];
if (standaloneEnvironment) {
  validateStandaloneEnvironment(process.env.EAS_BUILD_PROFILE, standaloneEnvironment);
}

// Development-client MapLibre builds remain tied to the current dev backend
// and its isolated test Clerk tenant; standalone profiles use the checks above.
if (process.env.EAS_BUILD_PROFILE === "development-maplibre-beta") {
  const rawApiUrl = process.env.EXPO_PUBLIC_API_URL;
  let apiUrl;
  try {
    apiUrl = new URL(rawApiUrl ?? "");
  } catch {
    // The check below reports only the variable name, never its value.
  }
  if (
    !apiUrl ||
    rawApiUrl !== apiUrl.origin ||
    apiUrl.protocol !== "https:" ||
    !apiUrl.hostname.endsWith(".replit.dev") ||
    apiUrl.hostname.includes(".expo.")
  ) {
    throw new Error("EXPO_PUBLIC_API_URL must be the shared HTTPS Replit API origin for the development build.");
  }
  if (!/^pk_test_[A-Za-z0-9_-]+$/.test(process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "")) {
    throw new Error("EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY must be the development Clerk publishable key for the development build.");
  }
}

module.exports = ({ config }) => {
  // The Replit Expo preview is served on the external 8080 port. Its proxy
  // forwards a portless Host header, so Expo's asset middleware needs this
  // one exact development origin rather than a permissive CORS wildcard.
  const expoPreviewHost = process.env.REPLIT_EXPO_DEV_DOMAIN;
  const expoPreviewOrigin = process.env.EXPO_PUBLIC_APP_ENV === "development" &&
    expoPreviewHost && /^[a-z0-9.-]+$/i.test(expoPreviewHost)
    ? `https://${expoPreviewHost}:8080`
    : null;
  const result = {
    ...config,
    // The beta must exclude both the Google plugin and its native package.
    plugins: isMapLibreBetaNativeProfile
      ? [
        ...(config.plugins ?? []).filter((plugin) =>
          !(Array.isArray(plugin)
            ? plugin[0] === "./plugins/withGoogleMapsNavigation"
            : plugin === "./plugins/withGoogleMapsNavigation")),
        "./plugins/withAndroidCoreLibraryDesugaring",
      ]
      : config.plugins,
    autolinking: isMapLibreBetaNativeProfile
      ? {
        ...config.autolinking,
        exclude: Array.from(new Set([
          ...(config.autolinking?.exclude ?? []),
          GOOGLE_NAVIGATION_PACKAGE,
        ])),
      }
      : config.autolinking,
    extra: {
      ...config.extra,
      ...(expoPreviewOrigin ? {
        router: { ...config.extra?.router, headOrigin: expoPreviewOrigin },
      } : {}),
      ...(googleMapsWebApiKey ? { googleMapsWebApiKey } : {}),
      ...(process.env.EXPO_PUBLIC_CLERK_GOOGLE_WEB_CLIENT_ID ? {
        EXPO_PUBLIC_CLERK_GOOGLE_WEB_CLIENT_ID: process.env.EXPO_PUBLIC_CLERK_GOOGLE_WEB_CLIENT_ID,
      } : {}),
      ...(process.env.EXPO_PUBLIC_CLERK_GOOGLE_ANDROID_CLIENT_ID ? {
        EXPO_PUBLIC_CLERK_GOOGLE_ANDROID_CLIENT_ID: process.env.EXPO_PUBLIC_CLERK_GOOGLE_ANDROID_CLIENT_ID,
      } : {}),
      ...(process.env.EXPO_PUBLIC_CLERK_GOOGLE_IOS_CLIENT_ID ? {
        EXPO_PUBLIC_CLERK_GOOGLE_IOS_CLIENT_ID: process.env.EXPO_PUBLIC_CLERK_GOOGLE_IOS_CLIENT_ID,
      } : {}),
      nativeBuildProfile,
      mapStack: isMapLibreBetaNativeProfile ? "beta" : "default",
    },
  };
  if (!isMapLibreBetaNativeProfile) return result;
  return withSettingsGradle(result, (mod) => {
    const marker = "rahalRnConfigCommand";
    if (!mod.modResults.contents.includes(marker)) {
      const target = "ex.autolinkLibrariesFromCommand(expoAutolinking.rnConfigCommand)";
      if (!mod.modResults.contents.includes(target)) {
        throw new Error("MapLibre beta could not isolate Google Navigation: Android autolinking template changed.");
      }
      mod.modResults.contents = mod.modResults.contents.replace(
        target,
        `def rahalRnConfigCommand = expoAutolinking.rnConfigCommand + ["--exclude", "${GOOGLE_NAVIGATION_PACKAGE}"]
  ex.autolinkLibrariesFromCommand(rahalRnConfigCommand)`,
      );
    }
    return mod;
  });
};
