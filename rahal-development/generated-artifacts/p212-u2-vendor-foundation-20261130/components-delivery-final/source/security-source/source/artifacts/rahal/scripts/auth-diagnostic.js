#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const source = (relativePath) => fs.readFileSync(path.join(projectRoot, relativePath), 'utf8');
const generatedSource = (relativePath) => {
  const file = path.join(projectRoot, relativePath);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
};
const status = (value, evidence, evidenceSource) => ({
  status: value,
  evidence,
  source: evidenceSource,
});
const passOrFail = (condition, evidence, evidenceSource) =>
  status(condition ? 'PASS' : 'FAIL', evidence, evidenceSource);

function createReport() {
  // Only read static, allowlisted project files. In particular, never inspect
  // process.env, .env files, credential stores, or generated build secrets.
  const packageJson = JSON.parse(source('package.json'));
  const appJson = JSON.parse(source('app.json'));
  const easJson = JSON.parse(source('eas.json'));
  const auth = source('app/auth.tsx');
  const layout = source('app/_layout.tsx');
  const runtimeConfig = source('lib/runtimeConfig.ts');
  const oauthCallback = source('lib/oauthCallback.ts');
  const account = source('app/account.tsx');
  const androidGradle = generatedSource('android/app/build.gradle');
  const androidManifest = generatedSource('android/app/src/main/AndroidManifest.xml');

  const directDependencies = {
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
  };
  const googleNativeAuthDependency = Object.keys(directDependencies).some((name) =>
    /(?:google.*sign.?in|sign.?in.*google|google-auth-session)/i.test(name),
  );
  const googleClerkSso = auth.includes('useSSO') &&
    auth.includes('startSSOFlow') &&
    auth.includes('"oauth_google"') &&
    auth.includes('strategy: provider');
  const googleNativeAuthAbsent = !googleNativeAuthDependency &&
    !appJson.expo.plugins.some((plugin) => {
      const name = Array.isArray(plugin) ? plugin[0] : plugin;
      return /(?:google.*sign.?in|sign.?in.*google)/i.test(name);
    });

  const configuredAndroidPackage = appJson.expo.android?.package;
  const gradlePackageMatches = configuredAndroidPackage && androidGradle &&
    androidGradle.includes(`namespace '${configuredAndroidPackage}'`) &&
    androidGradle.includes(`applicationId '${configuredAndroidPackage}'`);
  const androidManifestCallbackMatches = configuredAndroidPackage && androidManifest &&
    androidManifest.includes(`android:host="${configuredAndroidPackage}.hosted-callback"`);
  const configuredScheme = appJson.expo.scheme;
  const runtimeSchemeMatches = configuredScheme &&
    runtimeConfig.includes(`APP_SCHEME = "${configuredScheme}"`);
  const manifestSchemeMatches = configuredScheme && androidManifest &&
    androidManifest.includes(`android:scheme="${configuredScheme}"`);
  const previewProfile = easJson.build?.['preview-maplibre-beta'];
  const previewProfileDeclared = previewProfile?.environment === 'development' &&
    previewProfile?.env?.EXPO_PUBLIC_APP_ENV === 'preview' &&
    previewProfile?.env?.RAHAL_NATIVE_PROFILE === 'maplibre-beta';
  const localRedirectIsConfigured = auth.includes('AuthSession.makeRedirectUri') &&
    auth.includes('scheme: APP_SCHEME') &&
    oauthCallback.includes('options.nativeRedirectUri') &&
    oauthCallback.includes('return options.nativeRedirectUri') &&
    androidManifest?.includes('android:scheme="clerk"');
  const clerkProviderConfiguredInCode = packageJson.dependencies?.['@clerk/expo'] &&
    layout.includes('<ClerkProvider') &&
    layout.includes('tokenCache={tokenCache}');
  const sessionActivationInCode = auth.includes('createdSessionId && setActive') &&
    auth.includes('setActive({ session: createdSessionId })');
  const accountBootstrapInCode = account.includes('bootstrapAccount({ email, fullName: bootstrapName })') &&
    account.includes('if (!isLoaded || !isSignedIn || !user || !email) return');

  return {
    GOOGLE_NATIVE_MODULE: passOrFail(
      googleClerkSso && googleNativeAuthAbsent,
      googleClerkSso && googleNativeAuthAbsent
        ? 'PASS: no dedicated native Google sign-in module is configured by design; Google authentication uses Clerk browser SSO.'
        : 'FAIL: expected Clerk Google SSO and no dedicated native Google sign-in module.',
      ['app/auth.tsx', 'package.json', 'app.json'],
    ),
    GOOGLE_PROVIDER_CONFIG: status(
      'NOT_VERIFIED',
      'Clerk/Google provider enablement and OAuth credentials are dashboard-side configuration and are not inferable from this repository.',
      ['repository static configuration only'],
    ),
    CLERK_NATIVE_APP_CONFIG: status(
      'NOT_VERIFIED',
      clerkProviderConfiguredInCode
        ? 'Static app code configures ClerkProvider and its native token cache; Clerk dashboard application settings and runtime credentials cannot be verified here.'
        : 'Clerk native application settings and runtime credentials cannot be verified from this static inspection.',
      ['app/_layout.tsx', 'package.json', 'app.json'],
    ),
    ANDROID_PACKAGE: status(
      !androidGradle || !androidManifest ? 'NOT_VERIFIED' : gradlePackageMatches && androidManifestCallbackMatches ? 'PASS' : 'FAIL',
      !androidGradle || !androidManifest
        ? 'Generated Android files are absent; run a disposable local prebuild before checking package and callback registration.'
        : gradlePackageMatches && androidManifestCallbackMatches
        ? 'Expo Android package, generated Gradle namespace/application ID, and Clerk callback host agree.'
        : 'Expo Android package, generated Gradle identifiers, or Clerk callback host do not agree.',
      ['app.json', 'android/app/build.gradle', 'android/app/src/main/AndroidManifest.xml'],
    ),
    EXPO_SCHEME: status(
      !androidManifest ? 'NOT_VERIFIED' : runtimeSchemeMatches && manifestSchemeMatches ? 'PASS' : 'FAIL',
      !androidManifest
        ? 'Generated Android manifest is absent; run a disposable local prebuild before checking the registered scheme.'
        : runtimeSchemeMatches && manifestSchemeMatches
        ? 'Expo scheme, runtime OAuth scheme, and generated Android deep-link scheme agree.'
        : 'Expo scheme, runtime OAuth scheme, and generated Android deep-link scheme do not agree.',
      ['app.json', 'lib/runtimeConfig.ts', 'android/app/src/main/AndroidManifest.xml'],
    ),
    PREVIEW_ENV: status(
      'NOT_VERIFIED',
      previewProfileDeclared
        ? 'A local preview build profile declares preview app mode and the development EAS environment; remote EAS variables and the effective build environment are not available to this checker.'
        : 'The effective preview build environment is external to this static inspection and cannot be verified.',
      ['eas.json'],
    ),
    REDIRECT_CONFIGURATION: status(
      'NOT_VERIFIED',
      localRedirectIsConfigured
        ? 'Static code builds native OAuth redirects from the app scheme and auth route, and Android registers the Clerk callback scheme; provider-side redirect allowlists and end-to-end redirects are not verifiable here.'
        : 'Provider redirect allowlists and end-to-end redirects are external to this static inspection.',
      ['app/auth.tsx', 'lib/oauthCallback.ts', 'app.json', 'android/app/src/main/AndroidManifest.xml'],
    ),
    SESSION_ACTIVATION: status(
      'NOT_VERIFIED',
      sessionActivationInCode
        ? 'Static code activates a created Clerk session; actual authentication, provider response, and persisted runtime session cannot be verified without running the app.'
        : 'Actual authentication and persisted runtime session cannot be verified from static configuration.',
      ['app/auth.tsx', 'app/_layout.tsx'],
    ),
    ACCOUNT_BOOTSTRAP: status(
      'NOT_VERIFIED',
      accountBootstrapInCode
        ? 'Static account code bootstraps the signed-in Clerk user through the API; server availability and successful runtime account creation cannot be inferred.'
        : 'Successful runtime account bootstrap cannot be inferred from static configuration.',
      ['app/account.tsx', 'app/_layout.tsx'],
    ),
  };
}

function main() {
  process.stdout.write(`${JSON.stringify(createReport(), null, 2)}\n`);
}

if (require.main === module) main();

module.exports = { createReport };