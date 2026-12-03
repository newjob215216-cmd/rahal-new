# Credential protection and signing custody

The protection is a build gate, not a guarantee of complete runtime security.
It does not rotate keys or change signing identity, Health, AI, payments or sync.

## Repeatable checks

From the workspace root:

```
pnpm run security:test
pnpm run security:preflight
pnpm run security:history
node scripts/security/secret-preflight.mjs --artifact PATH_TO_UNPACKED_ARTIFACT
```

Exit 0 means the selected scan completed without unresolved findings; 1 means
findings block the build; 2 means verification itself failed, also blocking.
Do not bypass either nonzero outcome. Never use verbose/raw scanner reports.

Gitleaks 8.26.0 runs with its established default rules plus private-key and
literal-credential rules. The installer accepts the exact version or downloads
the exact official release, verifies its pinned SHA-256 before extraction and
extracts only the binary. The Linux/macOS x64/arm64 release checksums were
reviewed against the official release checksum list. No npm scanner wrapper
or unsigned install script is run. Nix development installation is additional;
EAS does not depend on the Nix executable path.

Every scanner report uses a metadata-only template: rule, file, line, commit
and location fingerprint. Match, Secret, source snippets and signed material
are never report fields. Child scanner/Git processes receive a minimal
environment, not server secrets. Installation/scan temporary directories are
removed in finally blocks. Exceptions require exact file, rule and source-line
SHA-256 with a review reason; a modified line is not approved automatically.
There is no whole-test/evidence allowlist.

Filename-keyed SHA-256 and explicitly named integrity hashes are classified
only after rescanning the residual line with all scanner rules enabled.
Ordinary hex API keys and unrelated new secrets on the same line remain
detectable. A native regression test pins the installed version's stdin line
number behavior; directory/history locations have a different convention.

Scan exclusions cover Git internals and installed third-party tools/dependencies,
plus the ignored Replit runtime-managed environment store. That secret store
is not source input and must never be opened or exported for audit convenience.
First-party tests, maps, build outputs, logs and retained evidence are not
excluded. Binary/encrypted archives are not claimed as content-scanned:
credential filenames are separately rejected if tracked or in a build archive.
Unpack distributables in an isolated directory and use artifact mode before
release; encrypted signing stores require owner-controlled custody evidence.

Root/mobile builds and direct mobile build.js invocation fail before export
on unresolved findings. The mobile build also scans generated static output.
EAS pre-install/post-install hooks protect the uploaded source/build tree,
including workers without Git history. They are not proof of remote build
execution or a final APK/IPA content inspection. Running Expo/EAS directly
outside these entry points can bypass package scripts; require these checks in
release operations and protect repository checks through the owner's Git host.

## Client/server boundary

Everything in an APK/IPA, JS bundle, map or Expo extra is extractable. Public
Clerk publishable keys, OAuth client IDs, API origins and client Maps keys are
configuration, not server credentials. Restrict Maps keys by platform identity,
web referrer and allowed APIs. Never ship a Clerk secret key, provider private
API key, database password, service-account private key or signing material.
The preflight inventories client environment references and rejects unknown
EXPO_PUBLIC variables, bracket-notation server-credential reads and dynamic/bulk
environment reads in client runtime source.
Build/server scripts are distinct from shipped runtime code.

## Signing identity: retain, do not regenerate

Both existing EAS files omit credentialsSource. Expo's documented default is
remote (EAS-managed), not proof that a particular key/certificate exists or is
recoverable. No existing key was downloaded, printed, generated or replaced.
Build profiles, package IDs and signing configuration remain unchanged.

Owner action, through the authorized Expo/Apple/Play account interfaces:

1. Verify the existing EAS project and each Android/iOS profile's credential
   source and key/certificate identity, without downloading keys for this audit.
2. Confirm Google Play App Signing enrollment and record which certificate is
   the app-signing key versus the upload key. Do not replace either key. Check
   continuity with the currently published application before any future change.
3. Confirm Apple team, distribution certificate/profile and APNs key ownership,
   validity, revocation status and authorized account recovery access.
4. If local signing is used, keep the existing keys in owner-controlled encrypted
   storage outside disposable workspaces, with a separately controlled recovery
   secret, authorized custodians and a tested recovery procedure. Record only
   identity metadata and recovery-test outcome, never key bytes/passwords.
5. Have the owner authorize rotation/revocation for any confirmed exposed live
   credential, including historical-only exposure. Removing a current file or
   ignoring it does not repair prior exposure. Do not rewrite history here.

Until those records are provided, signing custody/recoverability and Play
enrollment remain UNKNOWN. A repository scan cannot establish them.

References: Expo managed credentials, EAS JSON credentialsSource and npm hooks:
https://docs.expo.dev/app-signing/managed-credentials/
https://docs.expo.dev/build-reference/eas-json/
https://docs.expo.dev/build-reference/npm-hooks/
