# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

A Node.js + Express 5 REST API for a movie review system, written in TypeScript (strict mode, ES `import` syntax compiled to CommonJS). Data is stored in MongoDB through Mongoose. So far there are movies and users (auth); reviews are not built yet.

All source lives in `src/` and compiles to `dist/` (gitignored). Paths below are relative to `src/`.

- `app.ts`: builds and exports the Express app (`express.json()`), mounts the routers (`/movies`), and adds a central error handler (Mongoose `ValidationError` → 400, anything else → 500). It does not connect or listen, so tests can import it.
- `index.ts`: the entry point. It connects to MongoDB **before** calling `app.listen`, and exits if the connection fails.
- `routes/<resource>.routes.ts`: an `express.Router()` that maps HTTP verbs and paths to controller functions, with no logic of its own.
- `controllers/<resource>.controller.ts`: `async` handlers that call the model. They use no try/catch, because Express 5 forwards rejected promises to the error handler. Ids that are not valid ObjectIds are checked with `mongoose.isValidObjectId` and return 404, which avoids a CastError → 500.
- `models/<resource>.model.ts`: the Mongoose schema, typed by an `I<Resource>` interface passed to `new Schema<I...>()`, plus a `<Resource>Document` (`HydratedDocument`) type. The model is the default export. Validation rules (such as the required `title`) live here, not in the controllers.
- `middleware/auth.middleware.ts`: `requireAuth` checks `Authorization: Bearer <accessToken>`, sets `req.user = { id }`, and returns 401 otherwise.
- `utils/`: helpers with no Express or HTTP knowledge. `password.ts` has `hashPassword`/`comparePassword` (bcryptjs). `tokens.ts` handles JWT sign/verify plus `issueTokens(user)`.
- `config.ts`: JWT secrets and expiries, read from env.
- `types/express.d.ts`: adds `user?: { id: string }` to Express's `Request` type (global augmentation).
- `swagger.ts`: the base OpenAPI 3 definition (info, `bearerAuth` scheme, shared schemas/parameters/responses). `swagger-jsdoc` merges it with the `@openapi` JSDoc blocks above each route in `routes/*.routes.{ts,js}` (`.ts` from source, `.js` from `dist/`; tsc keeps comments). `app.ts` serves Swagger UI at `/api-docs` and the raw spec at `/api-docs.json`. When adding or changing a route, update its `@openapi` block (and shared schemas in `swagger.ts`).

## Authentication

- Email + password. `models/user.model.ts` stores only the bcrypt hash and has **no password logic** (no pre-save hook, no methods). Hashing and comparing happen in `utils/password.ts`, called from `controllers/auth.controller.ts`. The min password length (6) is checked in the register controller, because the schema only ever sees the hash. `password` and `refreshTokens` are `select: false` and are also stripped by `toJSON`.
- Routes (`/auth`):
  - `POST /register` → 201 `{ user, accessToken, refreshToken }`
  - `POST /login` → `{ user, accessToken, refreshToken }`
  - `POST /refresh` with `{ refreshToken }` → a new pair
  - `POST /logout` with `{ refreshToken }` → 204
  - `GET /me`, which needs an access token
- Access tokens are short-lived JWTs (`sub` = user id). Refresh tokens are JWTs with a random `jti`, signed with a separate secret and stored in `user.refreshTokens` (one per session).
- Refresh tokens **rotate**: each `/refresh` consumes the old token and issues a new one. If a validly signed token that is no longer stored is presented (reuse), all of that user's refresh tokens are revoked.
- Duplicate email → Mongo error 11000 → 409 in the central error handler in `app.ts`.
- Movie writes (POST/PUT/DELETE) require `requireAuth`. GETs are public.

New resources (such as reviews) should follow the same route → controller → model split.

## Configuration

- MongoDB must be running locally. The connection string is `process.env.MONGO_URI`, with the default `mongodb://localhost:27017/movie-reviews`.
- `PORT`: default `3000`.
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`: required when `NODE_ENV=production`. Otherwise they fall back to dev defaults in `config.ts`.
- `JWT_ACCESS_EXPIRES_IN` (default `15m`), `JWT_REFRESH_EXPIRES_IN` (default `7d`).

## Commands

- Install dependencies: `npm install`
- Build: `npm run build` (`tsc -p tsconfig.build.json`, `src/` → `dist/`)
- Run the server: `npm start` (builds first via `prestart`, then runs `node dist/index.js`)
- Dev server with reload: `npm run dev` (`tsx watch src/index.ts`, no build needed)
- Type-check everything, including tests: `npm run typecheck` (`tsc`, no emit)
- Run on a different port or database: `PORT=4000 MONGO_URI=mongodb://localhost:27017/other-db npm start`

- Run all tests: `npm test` (Jest, `--runInBand`, because the e2e files share one test DB)
- Unit tests only: `npm run test:unit`. These live in `tests/unit/`, mock the Mongoose model with `jest.mock` (the factory must return `{ __esModule: true, default: {...} }` because models are default exports), and need no DB.
- E2E tests only: `npm run test:e2e`. These live in `tests/e2e/`, connect via the shared `tests/e2e/db.ts` helper, use Supertest against `src/app.ts`, and need local MongoDB running. They use the `movie-reviews-test` DB (override with `MONGO_URI_TEST`), which is cleared before each test and dropped at the end.
- Run a single test file: `npx jest tests/unit/movies.controller.test.ts`, or filter by name with `-t "<name>"`

Tests run through `ts-jest`, which type-checks them too. There is no linter.

### TypeScript setup

- `tsconfig.json` covers `src/` and `tests/` with `noEmit`, and is used by the editor, `npm run typecheck` and ts-jest. `tsconfig.build.json` extends it and emits `src/` only into `dist/`.
- TypeScript is pinned to 6.x because ts-jest does not support TypeScript 7 (`peerDependencies: typescript >=4.3 <7`).
- `module: commonjs` with `moduleResolution: bundler`. The old `node` resolution is deprecated, and `node16` makes ts-jest warn unless `isolatedModules` is on, which would turn off type-checking during tests.

## Manual API testing

`requests.rest` holds HTTP requests for the VS Code REST Client extension (requests separated by `###`). Run "Login" first, because the movie write requests send its `accessToken`. Then run "Create a movie": later requests reuse its `_id` through `{{createMovie.response.body._id}}`. Start the server first, then send requests from that file. Add new entries there when adding routes.

## Notes

- E2E tests connect (in `tests/e2e/db.ts`) with `runtimeAdapters: { os }` (from `import os from "os"`). MongoDB driver 7.8 loads `os` via dynamic `import()`, which Jest's VM sandbox doesn't support. Without this option the connection fails with "Missing required sub-document 'driver'".
- Express 5 is used (not 4): async route handlers that throw or reject are passed to the error handler automatically, and path-matching syntax differs from Express 4 (e.g. wildcards must be named, like `/*splat`).
