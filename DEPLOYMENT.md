# Deployment

## CI

GitHub Actions runs on pushes to `main` and pull requests:

1. npm install with the lockfile.
2. Typecheck.
3. Lint.
4. Backend tests.
5. Frontend/backend build.
6. Playwright Chromium E2E.

No SocialFetch key or production database secret is required by CI.

## Recommended frontend hosting

Vercel Hobby is suitable for the React/Vite frontend. Set:

- `VITE_API_URL=https://<render-api-host>`

The repository includes `vercel.json`.

## Recommended backend hosting

Render Free is suitable for assessment deployment, subject to the documented idle spin-down behavior.

Required environment variables:

- `NODE_ENV=production`
- `MONGODB_URI=<MongoDB Atlas connection string>`
- `CLIENT_URL=https://<frontend-domain>`
- `PROFILE_PROVIDER=mock` or `socialfetch`
- `SOCIALFETCH_API_KEY=<secret>` when SocialFetch is enabled
- `SOCIALFETCH_BASE_URL=https://api.socialfetch.dev`
- `SOCIALFETCH_TIMEOUT_MS=10000`
- `PROFILE_CACHE_TTL_SECONDS=86400`

The repository includes `render.yaml`; secret values must be entered in the hosting dashboard or Render secret variables, not committed.

## Branch protection recommendation

After connecting a GitHub repository, configure branch protection to require the `Typecheck, lint, tests and build` and `Playwright E2E` checks before merging into `main`. Enable hosting auto-deploy only after these checks pass. Branch protection and deployment are not configured by this repository alone.

No GitHub remote, deployed URL, or production secrets are configured in the current workspace.
