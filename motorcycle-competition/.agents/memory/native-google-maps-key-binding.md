---
name: Native navigation migration boundary
description: The durable platform and authority boundaries for RAHAL's official Google native Navigation SDK integration.
---

Use one provider-neutral map/navigation domain and navigation state machine. Native mobile currently uses Google's official Navigation SDK while web stays on its separate browser provider. The intended beta direction is MapLibre with a replaceable basemap/search/routing stack; retain working native guidance only until its replacement has been built and physically validated. Phase 17 remains the sole ride-mileage authority; Navigation SDK samples never create rides or mileage.

**Why:** The official SDK requires custom development builds and cannot run in Expo Go. It owns a private native navigation location session and cannot consume Expo Location as a production input, so RAHAL must prevent duplicate app-owned map watchers without claiming control over Google's internal source. Removing native Google before the beta renderer/guidance replacement is validated would remove working guidance; the creator chose a phased transition rather than immediate disablement.

**How to apply:** Keep native support behind provider contracts, release the app-owned map location lease during guidance, and never feed SDK samples into Phase 17. Use actual SDK route segments and explicit pending metrics. Treat custom active-route recoloring, custom vehicle markers, satellite navigation, and custom maneuver payloads as unsupported unless a future SDK exposes stable APIs. Recheck Google's compatibility matrix before upgrading; the 0.16.x line is the compatible choice for the current pre-React-Native-0.87 stack. Keep the functional WebView rollback archive until separate restricted keys, native compilation, and physical-device behavior are verified.

An optional native Navigation SDK must remain unevaluated until the Map route has checked whether its required TurboModule is registered; otherwise even an unvisited Expo Router tab can trigger the SDK's enforcing import and an application-wide error cascade in a binary without the module.

**Why:** A build lacking `NavViewModule` was reported to fail before Garage validation, while route-level error handling inside the already-imported native view was too late.

**How to apply:** Probe native capability using React Native without importing the SDK, keep the import deferred until after the probe, and show a Map-only, explicit native-build-required state when unavailable. Web and unrelated screens must remain independent. Validate the fallback on a real native binary before claiming device success.

Native beta renderer validation and Google guidance now require separate, clean native-generation profiles; the embedded native profile, not a runtime-only flag, owns the renderer selection. The Google-enabled profile continues to require restricted platform keys, while a renderer-only MapLibre beta profile must not initialize Google just to compile.

**Why:** Merely omitting a config plugin does not remove its edits from an already-generated iOS or Android tree. A runtime beta flag can also select the wrong native module for the binary that was built. A successful prebuild proves project generation only, not native compilation, signed installation, or device behavior.

**How to apply:** Regenerate the ignored native tree cleanly when changing profiles, fail closed on unknown or mismatched profile metadata, and report build and device gates separately. Do not remove the Google implementation until replacement guidance is physically verified.

MapLibre beta must exclude Google Navigation from React Native's Android autolinking, not just omit its initialization plugin or add it to Expo's module exclusion list. Google default must still link it.

**Why:** Expo's module exclusion did not remove this React Native package from the Android linking graph. A physical beta binary without a Google API key then crashed while Google Navigation initialized before the MapLibre JavaScript branch ran. Earlier, while beta still linked Google, its Android AAR also required NIO rather than base core-library desugaring.

**How to apply:** Compare the actual React Native Android autolinking output for both clean profiles; fail closed if a changed native template prevents beta isolation. Treat generated project checks as evidence of configuration only, not proof of Gradle compilation or physical-device behavior.

An Expo development client's live Metro manifest may describe the default map profile even when the installed Android binary contains only the MapLibre map module. Do not treat the live manifest alone as proof of the installed native renderer.

**Why:** A shared development server can deliver metadata generated under a different profile from the signed native binary. Trusting that metadata alone can select an absent native module even when the intended renderer is installed. Physical Android testing later confirmed the MapLibre beta map rendered after selection used native availability.

**How to apply:** Resolve the renderer against non-enforcing native-module availability before importing either SDK; prefer Google when it is linked in a default binary. Keep missing modules as an explicit Map-only failure and require physical-device evidence before claiming rendering works.

The standalone MapLibre-beta Android renderer and basemap foundation passed physical-device acceptance. Preserve that renderer and the inactive-Google beta boundary; do not rebuild MapLibre, switch to Google, or publish unverified Golden Roads merely to populate a test. Discovery, ride, history, and sharing UI defects are separate product concerns, not reasons to replace the renderer.

**Why:** The creator reported a real installed standalone APK launching directly into RAHAL with stable light/dark MapLibre rendering and usable roads, basemap, and location. The same physical run identified separate product failures in nearby discovery, ride reset, and full history.

**How to apply:** Keep renderer and native profiles unchanged while fixing verified product defects. Treat release bundling and prebuild as configuration evidence only; new JavaScript behavior still needs its own signed-device retest. Leave Golden Roads unpublished until verified publication, and preserve the Google-default profile.