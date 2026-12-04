import { build } from "esbuild";
import { createRequire } from "node:module";
import { HarnessBlocked } from "./replayPresentationReset";

/** Web test boundary; records direction requests, not native restart behavior. */
export function createReplayNativeBinding() {
  const state = { allowedRTL: true, forcedRTL: false, calls: [] as { api: string; value: boolean }[] };
  const I18nManager = {
    get isRTL() { return state.allowedRTL && state.forcedRTL; },
    allowRTL(value: boolean) { state.allowedRTL = Boolean(value); state.calls.push({ api: "allowRTL", value: Boolean(value) }); },
    forceRTL(value: boolean) { state.forcedRTL = Boolean(value); state.calls.push({ api: "forceRTL", value: Boolean(value) }); },
  };
  return { Platform: { OS: "web" }, I18nManager, state };
}

// Same real provider/sender bundling for semantic tests and focused fixture tests.
export async function loadReplayPreferenceModules(mobile: string, bindings: any) {
  const require = createRequire(`${mobile}/package.json`);
  const reactNative = createReplayNativeBinding();
  bindings.reactNative = reactNative;
  async function bundle(path: string) {
    try {
      const result = await build({
        entryPoints: [path], bundle: true, write: false, format: "cjs", platform: "node",
        plugins: [{ name: "test-only-platform-io", setup(b) {
          b.onResolve({ filter: /^(react|react-native|@react-native-async-storage\/async-storage|@workspace\/api-client-react)$/ }, args => ({ path: args.path, namespace: "fixture" }));
          b.onResolve({ filter: /^\.\/(privateUpload|privateUploadRuntime|syncIdentity)$/ }, args => ({ path: args.path, namespace: "fixture" }));
          b.onLoad({ filter: /.*/, namespace: "fixture" }, args => ({ contents:
            args.path === "react" ? "module.exports=bindings.React" :
            args.path.includes("async-storage") ? "module.exports=bindings.storage" :
            args.path === "react-native" ? "module.exports=bindings.reactNative" :
            args.path === "./syncIdentity" ? "exports.getSyncUserId=()=>bindings.actor" :
            args.path === "@workspace/api-client-react" ? "exports.customFetch=()=>{throw Error('Explicit fixture transport required')}" :
            "exports.uploadPlatform='web';exports.uploadPrivateMotorcycleFile=exports.prepareNativeUploadSource=()=>{throw Error('Provider access forbidden')}",
          }));
        }}],
      });
      const module = { exports: {} as any };
      new Function("bindings", "module", "exports", "require", result.outputFiles[0].text)(bindings, module, module.exports, require);
      return module.exports;
    } catch (error) { throw new HarnessBlocked(`platform module fixture failed: ${path}`, error); }
  }
  return { locale: await bundle(`${mobile}/localization/index.ts`),
    sender: await bundle(`${mobile}/lib/historySync.ts`), reactNative };
}