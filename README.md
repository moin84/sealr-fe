# Sealr frontend

React, TypeScript and Vite power the web app. See the [workspace guide](../README.md) for Docker, first sign-in, invitations and production deployment.

## Develop locally

Run the API on port 8080 using the [backend instructions](../sealr-backend/README.md). From `sealr-frontend/` with Node.js and npm installed, run the following commands.

```sh
npm ci
npm run dev
```

Open [the frontend](http://localhost:5173). Vite proxies `/api` to `http://localhost:8080`. To change the target, set `VITE_API_PROXY_TARGET` in the process environment before starting Vite. Root Compose sets it to `http://api:8080`. Keep credentials and bootstrap codes out of client configuration.

## Browser flows

| Route | Behavior |
| --- | --- |
| `/login` | Sign in with `POST /api/session` and `{email,password}`. A successful response contains `{user:{name,email}}` and an HttpOnly session cookie. |
| `/join` | Enter the first admin code or use an invitation. The `code` query parameter pre-fills the form. Sign out before opening a link. `POST /api/register` returns to sign-in without starting a session. |
| `/projects` | Search names and slugs and filter Active or Inactive within the list returned by `GET /api/projects`. The row menu opens a project in the same or a new tab. **Create project** opens a dialog with name, optional description and status. It uses `POST /api/projects`. |
| `/projects/:id` | Overview and Members fetch the project and its memberships. Super admins edit via `PATCH /api/projects/:id`. **Invite person** uses `POST /api/projects/:id/invitations`. |

Concurrent GET requests for the same path share an in-flight request. Completed responses are not cached. The app restores sessions with `GET /api/session/me`. Controls depend on `GET /api/me/permissions` and project membership. Super admins invite project admins. Project admins invite members and select permissions. Sign out calls `POST /api/session/logout`.

## UI and checks

- `src/components/Docs.tsx` contains the guide available on authenticated project screens. Keep its actions in sync with the UI and deployment scripts.
- `Brand.tsx` displays the original transparent `public/sealr.png`. The browser tab uses `public/favicon.svg`. Inter Variable is bundled locally through Fontsource in `src/index.css`.
- Run `npm run lint`, `npm test` and `npm run build`. Verify Docs appears only after sign-in, invitation prefill, project access, filters, empty states and account sign-out at desktop and mobile widths.
- Publish `dist/` over HTTPS with the same-origin API proxy and history fallback in the [deployment guide](../README.md). Vite's development proxy is absent from the production build.
