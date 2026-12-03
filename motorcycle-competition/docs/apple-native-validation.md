# Apple sign-in: configuration and device verification

Status: **code corrected; real iPhone flow unverified**. The iOS button uses Clerk Expo's native Apple authentication flow, not the browser SSO `oauth_apple` strategy that previously produced “Apple does not match one of the allowed values of parameter strategy.” Google sign-in remains on its existing path.

Before treating Apple sign-in as verified, an authorized operator must confirm the following **in the Development Clerk instance and the Apple/iOS signing configuration**:

- The Apple sign-in connection is enabled for the intended Clerk instance. Development and Production are separate; checking one does not validate the other.
- The native iOS application identity accepted by Clerk matches the installed app's bundle identifier, **`com.rahal.app`**, and the Apple Developer Team ID matches the team that signs that binary. The Team ID has **not** been observed here; do not invent it.
- The Apple connection's required credentials/configuration, if applicable to the instance's setup, belong to that same Apple Developer team and are valid. Do not copy them into the app source or logs.
- The signing team, App ID, provisioning profile, and built app include the **Sign in with Apple** capability/entitlement. Expo configuration introspection showed the declared entitlement, **not** the entitlement in a signed installed binary.
- Use a custom, signed iOS build with the required native module; an Expo web preview or Expo Go cannot establish that native Apple authentication works.

The currently available Replit-managed Clerk dashboard access reports `requires_personal_pro`; its Apple connection and native-application settings could not be inspected here. These are checks to be performed by someone with authorized access, **not** claims that the settings are correct. No authentication bypass is permitted to compensate for missing configuration.

On a real iPhone with the signed build, record the result of each step: Apple button → native Apple sheet → Clerk session activation → RAHAL account bootstrap → authenticated API request bearing a refreshed Clerk token → authenticated home and map. Then check sign-out, re-login, and session restoration after a full app restart. Re-test Google separately. A passed typecheck, simulated response, browser preview, or config introspection does not substitute for this sequence.