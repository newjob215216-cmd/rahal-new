# RAHAL Control Center operations

## Production contract

- The Control Center is a separate web artifact mounted at `/control-center/`.
- Static hosting must rewrite `/control-center/*` to the Control Center `index.html`.
- `/api/*`, including `/api/__clerk`, must route to the API artifact on the same public origin.
- Production builds require a live Clerk publishable key and a same-origin relative or HTTPS Clerk proxy URL ending exactly in `/api/__clerk`.
- The API requires the production database, live Clerk server and publishable keys, and an explicitly configured trusted-proxy policy.
- A separate Control Center custom hostname may point at the same deployment. Replit manages DNS verification and TLS; attach and verify it in Publishing before calling it live.

## Trusted administrator provisioning

There is no HTTP route, client action, first-user promotion, Clerk metadata role, or automatic seed that grants administrator access.

After verifying the intended founder's production Clerk user ID out of band, run this trusted operation against the production environment:

```sh
pnpm --filter @workspace/api-server admin:provision -- user_VERIFIEDCLERKID
```

The user must already exist in `rahal_users`. The operation is transactional and idempotent: it creates or reactivates only that exact `admin_principals` row and appends a bounded, redacted audit entry. Do not paste session tokens, passwords, email addresses, or other credentials into the command.

## Production verification record

Record only timestamps, HTTP status codes, route names, certificate metadata, and redacted Clerk user IDs. Never capture cookies, authorization headers, tokens, request bodies, private locations, AI conversations, documents, or storage paths.

The release operator must complete these eight scenarios after publishing:

1. **DNS/TLS and first paint:** open the production Control Center hostname and confirm a valid certificate and Control Center landing page.
2. **Direct route:** open `/control-center/users` in a new browser navigation and refresh; confirm the SPA loads rather than the rider app or a 404.
3. **Unauthenticated API:** request `/api/admin/me` in a signed-out browser; record `401 UNAUTHENTICATED`.
4. **Ordinary user:** sign in as a non-admin; record `403 FORBIDDEN` for `/api/admin/me` and another admin endpoint.
5. **Inactive admin:** deactivate a test principal out of band; record `403 FORBIDDEN`.
6. **Active admin refresh:** sign in as an active provisioned admin, load all Control Center sections, refresh a direct route, and confirm access remains.
7. **Logout:** sign out, refresh, and confirm admin data is cleared and `/api/admin/me` returns `401`.
8. **Tampering:** modify client state and send spoofed role/admin/forwarded-user headers in browser developer tools; confirm requests remain `401` or `403` and no administrative response is returned.

Confirm successful access and authenticated denials appear in the append-only administrative audit log with bounded, redacted metadata.

### Verification run — 2026-09-18

| Scenario | Result | Evidence |
| --- | --- | --- |
| Generated production hostname DNS/TLS and first paint | Pass | `https://rahal-motorcycle-companion.replit.app/control-center/` returned 200, TLS verification code 0, and the Control Center title. |
| Direct production route | Pass | `/control-center/users` returned 200 with the Control Center title. |
| Unauthenticated production API | Pass | `/api/admin/me` returned `401 UNAUTHENTICATED`. |
| Separate Control Center custom hostname | Pending release operation | Deployment metadata reported no additional hostname. Attach and verify the intended hostname in Publishing. |
| Ordinary production user | Pending operator session | Requires a production ordinary-user account; do not create or record credentials in this file. |
| Inactive production admin | Pending operator session | Requires a deliberately inactive production test principal. |
| Active admin refresh and logout | Pending operator session | Requires the out-of-band provisioned production administrator session. |
| Browser tampering | Pending operator session | Requires browser developer tools in the production ordinary-user and administrator sessions. |

The automated PostgreSQL integration suite separately verifies unauthenticated, ordinary-user, inactive-admin, active-admin, spoofed-header, route-wide authorization, response redaction, denial/success audit evidence, and append-only audit enforcement.