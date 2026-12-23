# Backend Test Strategy

## Commands

```bash
npm run test
npm run test:coverage
npm run lint
npm run build
npm run test:e2e
```

## Unit coverage

- LinkedIn URL validation and normalization.
- Profile identifier extraction.
- Mock and SocialFetch response mapping.
- Provider cache hit/miss behavior.
- Database failure mapping.
- Provider authentication, timeout, and endpoint construction.

## Integration coverage

- Valid LinkedIn profile lookup.
- Invalid URL and SSRF-like host rejection.
- Mock provider response.
- Cache metadata on repeated lookup.
- Provider not-found and malformed provider response behavior.

## Isolation

Tests use in-memory repositories and mocked fetch implementations. They do not require:

- A SocialFetch API key.
- A live SocialFetch request.
- A MongoDB production database.
- MongoDB Memory Server.
