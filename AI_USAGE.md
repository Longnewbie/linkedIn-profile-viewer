# AI Usage

## Tools used

An AI coding assistant (Copilot SDK in VS Code) was used during implementation.

## Areas assisted

- Repository assessment and implementation sequencing.
- React/Vite and Express/TypeScript project scaffolding.
- Backend provider, profile mapping, MongoDB cache, and API flow.
- Frontend form, profile display, validation, and error/loading states.
- Unit, integration, and Playwright test creation.
- CI and deployment configuration and project documentation.

## Example AI output modified

The first cache implementation reused any unexpired profile, regardless of its `source`. This could have shown a cached mock result after switching to SocialFetch. I changed the cache rule to reuse an entry only when its source matches the currently selected provider, and added a regression test for switching providers.

SocialFetch calls are also kept in the backend rather than the browser so the API key is never exposed to frontend code.

## Verification

AI-generated changes were checked with TypeScript typechecking, ESLint, Vitest/Supertest, Playwright, and production builds. SocialFetch integration details were compared with the provider's published API documentation. No production deployment or live profile lookup is claimed as verified.
