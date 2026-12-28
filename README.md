# CRED CRM Super Admin

React and TypeScript single-page application with a standalone mock sign-in page and a protected tenant dashboard. Dashboard metrics and tenant records come from local fixtures in `src/features/dashboard/dashboard.mock.ts`.

## Start locally

Install Node.js 24 with npm. Extract the archive, open the directory containing package.json and run the following commands.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. Signed-out visitors go to `/login`. Use the demo credentials in `src/features/auth/auth.mock.ts`. Successful sign-in opens `/dashboard`. No backend or environment edits are needed. Stop the server with Ctrl+C.

## File guide

| Path                                               | Responsibility                                                                                    |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| index.html and src/main.tsx                        | Mount React, the query provider and the browser router once.                                      |
| src/app/paths.ts                                   | Share route constants between navigation and route declarations.                                  |
| src/app/routes.tsx                                 | Register lazy pages inside the layout and handle route errors and unknown paths.                  |
| src/app/queryClient.ts                             | Set shared cache and retry defaults. Data stays fresh for 30 seconds. Retries are manual.         |
| src/config/settings.ts and env.ts                  | Validate settings with Zod and expose the active Vite profile.                                    |
| src/layouts/AdminLayout.tsx                        | Render one sidebar, header and main outlet. The menu toggles navigation on narrow screens.        |
| src/styles/tokens.css and global.css               | Define design values, base styles and responsive layout rules.                                    |
| src/features/auth/SignInPage.tsx and sign-in.css   | Render the standalone responsive sign-in form.                                                    |
| src/features/auth/useSignIn.ts                     | Validate input and manage the sign-in mutation and cancellation.                                  |
| src/features/auth/auth.service.ts and auth.mock.ts | Simulate a delayed response with sample credentials.                                              |
| src/features/auth/session.ts                       | Manage the mock session and optional email recall in sessionStorage.                              |
| src/features/dashboard/DashboardPage.tsx           | Compose the KPI cards, charts, searchable tenant table and sign-in feedback.                      |
| src/features/tenants/TenantAccountsPage.tsx        | Open `/tenants` in List View. List and Grid share filters and selection.                          |
| src/shared/api/dataSource.ts                       | Select a fixture or an API adapter without changing the UI.                                       |
| src/shared/api/client.ts                           | Configure Axios, request timeout, optional token and 401 callbacks. Block transport in mock mode. |
| src/shared/api/errors.ts                           | Convert failures to safe messages and preserve HTTP status for callers.                           |
| src/shared/components/Feedback.tsx                 | Share accessible loading and retry feedback.                                                      |
| src/shared/forms/useValidatedForm.ts               | Connect React Hook Form to Zod with validation on blur.                                           |
| src/**/\*.test.ts and src/**/*.test.tsx            | Exercise routing, forms, config, mock isolation and simulated requests.                           |
| vite.config.ts and tsconfig.json                   | Configure Vite, early environment validation, Vitest with jsdom and strict TypeScript.            |
| package.json and package-lock.json                 | Define scripts and dependencies and pin the installed dependency tree.                            |
| eslint.config.js and .prettierrc                   | Enforce code quality, hook rules, Axios import boundaries and formatting.                         |
| AGENTS.md                                          | Give future contributors and coding agents the standing project rules.                            |

## Tenant onboarding

Open `/tenants/new` from the Dashboard or Tenants. The new account appears in Tenants after creation. Mock accounts and edits stay in memory until refresh or logout. Logos stay local. No email, payment or live API access is triggered.

## Mock authentication

The session marker survives refresh in the current tab. Remember this device optionally retains the email in that tab after logout. Log out clears the marker and query cache. Password recovery is unavailable. Development builds log the mock response without credentials. Frontend guards are for demonstration only. A real deployment needs server-side authentication and authorization.

## Environments

Every profile starts in mock mode with a 15-second timeout. Vite reserves the local suffix for private overrides, so the local profile uses the mode name workstation.

| Profile     | Tracked file     | Command                                     |
| ----------- | ---------------- | ------------------------------------------- |
| Local       | .env.workstation | npm run dev                                 |
| Development | .env.development | npm run dev:development                     |
| Staging     | .env.staging     | npm run build -- --mode staging             |
| Testing     | .env.testing     | npm test or npm run build -- --mode testing |
| Production  | .env.production  | npm run build                               |

Use a gitignored mode-specific override such as `.env.workstation.local` for machine settings. Restart Vite after changes. Builds embed settings at build time. Rebuild for each deployment. Keep secrets out of all VITE_ variables because browsers can read them. The host should serve index.html for client routes on direct navigation and refresh, while excluding API paths and assets.

## Add one approved screen

1. Review the supplied reference and existing components.
2. Add a folder under src/features for the feature. Keep its page, local components, typed service, mocks, schemas and query hooks together as needed. Promote genuinely shared code to src/shared.
3. Add the path and a lazy child route. Use the existing outlet and feedback components. Add navigation only when requested.
4. Keep server state in TanStack Query. Include relevant parameters in query keys and forward the abort signal. Keep form state in React Hook Form. Pass the schema and initial values to useValidatedForm.
5. Add tests, check direct loading, refresh, keyboard access and responsive behaviour, then run npm run check.

## Connect Spring Boot later

The data flow is page → query hook → feature service → mock or Axios adapter. Agree on paths, DTOs, errors, pagination, authentication and cross-origin policy with the API team first. The following illustrative service pattern uses contract values supplied by the feature.

```ts
export const loadData = dataSource(
  async () => fixture,
  async (client, signal) => {
    const { data } = await client.get<unknown>(contractPath, { signal });
    return toViewModel(responseSchema.parse(data));
  },
);
```

Use a relative path beginning with one slash. Keep the returned view model identical to the mock shape. Wire the session provider into createClient in client.ts when the authentication method is agreed. The optional getAccessToken and onUnauthorized hooks support bearer sessions. Cookie-based sessions require separate coordination for credentials and CSRF. No token storage or login behaviour is assumed.

After implementing the real adapters, set VITE_DATA_SOURCE to api and VITE_API_BASE_URL to the approved absolute HTTP(S) base URL. VITE_REQUEST_TIMEOUT_MS accepts 1 through 120000. VITE_APP_ENV identifies the profile. A missing API URL stops the build in API mode. A missing adapter displays an explicit error instead of silently showing fixtures. The sign-in service has no remote adapter yet. Replace the mock session checks with the agreed authentication flow before enabling API mode.

## Quality checks

- npm run format applies Prettier. npm run format:check verifies it.
- npm run lint checks ESLint rules.
- npm test runs Vitest in the testing profile with simulated network adapters.
- npm run build type-checks and creates dist. npm run preview serves the last build locally.
- npm run check runs formatting verification, lint, tests and production build in sequence.
