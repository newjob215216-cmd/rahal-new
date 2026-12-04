# 02 — Genuine authentication flow

Existing application support:

1. `artifacts/rahal/app/auth.tsx:380–422` validates signup fields, calls signUp.password with email/password, then signUp.verifications.sendEmailCode.
2. `auth.tsx:424–477` calls verifyEmailCode, requires successful provider completion and finalizes the signup/session. Display-name staging is not identity authority.
3. Existing-user sign-in (`auth.tsx:294–370`) calls signIn.create, emailCode.sendCode, emailCode.verifyCode and finalize on completion.
4. The Clerk provider and token cache maintain client session state; useAuth().getToken supplies the normal API transport (`_layout.tsx:228–235,359–425`).
5. Server Clerk middleware verifies normal requests; authenticatedUserId returns getAuth(req).userId. Body IDs, fixed mock bearer and HMAC headers are not acceptable alternatives.

Signup/sign-in SDK paths are **EXISTING AND APPROVED** ordinary application features. Email delivery, mailbox control, provider-enabled sign-in methods, session issuance and verification availability are **EXTERNAL DEPENDENCY**. An approved qualification-only mailbox and lifecycle are **MISSING**.

The smallest candidate uses these existing email flows with an explicitly authorized qualification-only address. No real user's mailbox, social account or session may be reused. No fixed OTP, invented verified flag, fake session or forged claim is proposed. No approved provider-testing-code helper was identified in the inspected repository paths.

For bootstrap, the backend separately calls the provider user API and requires the **primary email address** to have verification.status = verified (`routes/account.ts:42–50,57–90`). A locally entered email, a display name, a decoded JWT, or a successful earlier client step is not a substitute for that server lookup.

The NODE_ENV=test/mock bootstrap exception accepts a different body contract and is unsuitable for genuine qualification. Keep it inactive. Failure of provider lookup must retain the existing failure response, not fall back to caller input.
