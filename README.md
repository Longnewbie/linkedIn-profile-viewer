# LinkedIn Profile Viewer

A React and Express application for looking up a LinkedIn profile URL through a backend provider and presenting normalized professional profile information.

> **Project status:** Local development and CI configuration are implemented. The project has not been published to a GitHub repository or deployed; there is no verified CI badge or deployed URL yet.

## Features

- Accepts LinkedIn `/in/{handle}` profile URLs only.
- Calls SocialFetch only from the backend, or uses a deterministic mock provider.
- Normalizes provider data before returning it to the frontend.
- Displays headline, image, location, about, experience, education, and skills when available.
- Caches normalized profiles in MongoDB for the configured TTL and indicates the data source.
- Includes backend unit/integration tests and Playwright browser tests.

## Technology

- Frontend: React, TypeScript, Vite, Tailwind CSS.
- Backend: Node.js, Express, TypeScript, Zod, Mongoose.
- Database: MongoDB.
- Provider: SocialFetch or local mock provider.
- Testing: Vitest, Supertest, Playwright.
- CI: GitHub Actions.

## Architecture

```text
Browser
  -> React form and client-side URL validation
  -> POST /api/v1/profiles
  -> Express route/controller
  -> ProfileService
       -> MongoDB cache lookup
       -> MockProfileProvider or SocialFetchProfileProvider
       -> source-specific mapper
       -> MongoDB upsert
  -> normalized application response
```

Provider responses are not returned directly to the browser. The backend owns provider selection and API credentials. Cache entries are only reused when both their expiry is in the future and their source matches the currently selected provider.

## Requirements

- Node.js 22 LTS or later (CI uses Node.js 22).
- npm.
- MongoDB local instance or MongoDB Atlas URI.
- SocialFetch API key only when using the live provider.

## Local setup

From the project root:

```powershell
npm ci
Copy-Item .env.example apps/api/.env
```

Edit `apps/api/.env` and set `MONGODB_URI`. The default provider is `mock`, so no SocialFetch key is needed to start and test locally.

To use SocialFetch, set:

```env
PROFILE_PROVIDER=socialfetch
SOCIALFETCH_API_KEY=sfk_your_key
SOCIALFETCH_BASE_URL=https://api.socialfetch.dev
```

Keep the key private. Do not commit `.env` files.

Start the frontend and backend:

```powershell
npm run dev
```

- Frontend: http://localhost:5173
- Backend health: http://localhost:5000/health

The Vite development server proxies `/api` requests to the local backend. For a deployed frontend, define `VITE_API_URL` in the frontend build environment.

## Environment variables

| Variable | Purpose | Default |
|---|---|---|
| `NODE_ENV` | Runtime environment | `development` |
| `PORT` | Backend port | `5000` |
| `CLIENT_URL` | Allowed frontend origin | `http://localhost:5173` |
| `MONGODB_URI` | MongoDB connection | Local MongoDB URI |
| `PROFILE_PROVIDER` | `mock` or `socialfetch` | `mock` |
| `SOCIALFETCH_API_KEY` | Backend-only SocialFetch credential | Empty |
| `SOCIALFETCH_BASE_URL` | SocialFetch API origin | `https://api.socialfetch.dev` |
| `SOCIALFETCH_TIMEOUT_MS` | Provider request timeout | `10000` |
| `PROFILE_CACHE_TTL_SECONDS` | Cache lifetime | `86400` |
| `VITE_API_URL` | Frontend API origin for deployment | Empty (relative URL) |

The API validates its environment on startup and requires `SOCIALFETCH_API_KEY` when `PROFILE_PROVIDER=socialfetch`.

## API

### `POST /api/v1/profiles`

Request:

```json
{
  "url": "https://www.linkedin.com/in/example-profile/"
}
```

Success response:

```json
{
  "success": true,
  "data": {
    "id": "example-profile",
    "linkedinUrl": "https://www.linkedin.com/in/example-profile/",
    "name": "Profile name",
    "headline": null,
    "profileImage": null,
    "location": null,
    "summary": null,
    "currentCompany": null,
    "companyLogo": null,
    "experiences": [],
    "educations": [],
    "skills": []
  },
  "meta": {
    "source": "mock",
    "cached": false,
    "fetchedAt": "2026-12-22T00:00:00.000Z"
  }
}
```

The success response above documents the shape only; its values are illustrative. In production, the API returns mapped provider data. Error responses include `success: false` and an application error `code` and `message`.

Common status codes:

- `400`: invalid LinkedIn URL or request.
- `404`: provider reports that the profile was not found.
- `429`: local or upstream rate limit.
- `502`: invalid provider response or provider authentication failure.
- `503`: provider/database unavailable.
- `504`: provider request timeout.

## SocialFetch integration

The live integration uses the official documented operation:

- API: [Get LinkedIn profile](https://www.socialfetch.dev/docs/api/v2/linkedin/profiles/get)
- Method/path: `GET /v2/linkedin/profiles`
- API origin: `https://api.socialfetch.dev`
- Authentication: `x-api-key` header.
- Request parameter: `handle`.
- Lookup outcome: `data.lookupStatus`.

The endpoint documentation currently lists a cost of 5 credits per profile lookup. Verify current pricing, quotas, privacy/retention terms, and applicable LinkedIn terms before enabling live lookups or storing results. SocialFetch's [Terms](https://www.socialfetch.dev/terms) state that customers remain responsible for third-party platform terms and applicable law; its [Privacy Policy](https://www.socialfetch.dev/privacy) describes handling of customer API workloads.

The application currently stores normalized results in MongoDB for `PROFILE_CACHE_TTL_SECONDS` (24 hours by default). This is an application cache, not a provider archive. Confirm that this retention and your intended use comply with the applicable agreements and law before production use.

## Database

The `Profile` collection stores normalized profile fields, source, fetch time, and expiry time. It does not store raw SocialFetch response bodies or provider credentials. It has a unique index on `profileIdentifier` and a regular index on `expiresAt`; automatic TTL deletion is not enabled.

See [DATABASE.md](./DATABASE.md) for details.

## Testing and quality checks

```powershell
npm run typecheck
npm run lint
npm run test
npm run test:coverage
npm run test:e2e
npm run build
```

Tests use mocked provider calls and in-memory repositories; no SocialFetch API key or production database is required. Playwright tests intercept the API request and do not call the live provider.

See [TESTING.md](./TESTING.md).

## CI/CD and deployment

GitHub Actions configuration is in `.github/workflows/ci.yml`. It runs typecheck, lint, backend tests, build, and Playwright E2E on pull requests and pushes to `main`.

Render and Vercel configuration examples are included in [DEPLOYMENT.md](./DEPLOYMENT.md), [render.yaml](./render.yaml), and [vercel.json](./vercel.json). No deployment has been performed, no GitHub remote is configured, and no CI badge or production URL is available yet. Configure hosting credentials and secrets in the provider dashboards, never in the repository.

## Limitations

- Profile fields depend on provider availability and may be absent.
- SocialFetch live calls may consume credits and require a valid API key.
- Cache retention and data use must be reviewed against current provider, platform, and legal requirements.
- The in-memory rate limiter is process-local and is not a distributed production rate limiter.
- The free hosting options documented in [DEPLOYMENT.md](./DEPLOYMENT.md) may sleep or have other plan limits.
- No production deployment or live SocialFetch lookup has been verified.
