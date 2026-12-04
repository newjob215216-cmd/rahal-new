const { withAppBuildGradle } = require("expo/config-plugins");

const DESUGAR_DEPENDENCY = "com.android.tools:desugar_jdk_libs_nio:2.0.4";

function enableCoreLibraryDesugaring(source) {
  if (!/^\s*android\s*\{/m.test(source) || !/^dependencies\s*\{/m.test(source)) {
    throw new Error("Cannot find Android app and dependencies blocks for core library desugaring.");
  }

  let result = source;
  const compileOptions = /\bcompileOptions\s*\{([^{}]*)\}/m;
  if (compileOptions.test(result)) {
    result = result.replace(compileOptions, (block) => {
      if (/\bcoreLibraryDesugaringEnabled\s+true\b/.test(block)) return block;
      if (/\bcoreLibraryDesugaringEnabled\s+false\b/.test(block)) {
        return block.replace(/\bcoreLibraryDesugaringEnabled\s+false\b/, "coreLibraryDesugaringEnabled true");
      }
      return block.replace(/\}$/, "    coreLibraryDesugaringEnabled true\n    }");
    });
  } else {
    result = result.replace(
      /^(\s*android\s*\{)/m,
      "$1\n    compileOptions {\n        coreLibraryDesugaringEnabled true\n    }",
    );
  }

  if (!result.includes(DESUGAR_DEPENDENCY)) {
    if (/^\s*coreLibraryDesugaring\s*[\s(]/m.test(result)) {
      throw new Error("Unexpected existing core library desugaring dependency in Android app.");
    }
    result = result.replace(
      /^dependencies\s*\{/m,
      `$&\n    coreLibraryDesugaring '${DESUGAR_DEPENDENCY}'`,
    );
  }
  return result;
}

function withAndroidCoreLibraryDesugaring(config) {
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== "groovy") {
      throw new Error("Expected a Groovy Android app build.gradle.");
    }
    mod.modResults.contents = enableCoreLibraryDesugaring(mod.modResults.contents);
    return mod;
  });
}

module.exports = withAndroidCoreLibraryDesugaring;
module.exports.enableCoreLibraryDesugaring = enableCoreLibraryDesugaring;