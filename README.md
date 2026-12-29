# Agoralane

Marketplace storefront.

## Local

Start the backend first (`npm run dev` in `../backend`), then:

```bash
pnpm install
pnpm run dev
```

The app runs in the Cloudflare Vite dev server on http://localhost:5173. Server rendering reads the catalog from the
local `allora-backend-dev` Worker. The two find each other through `CLOUDFLARE_DEV_REGISTRY_PATH`, which both `dev`
scripts set to `../.dev-registry`, so keep `frontend/` and `backend/` side by side.

Requests made in the browser go to `VITE_API_URL`, or to https://api-dev.agoralane.com when it is not set. To use the
local backend there too, copy `.env.example` to `.env`.

`pnpm run preview:cf` builds the app and serves the result locally. It needs the backend as well.

## Checks

```bash
pnpm run check
```

This runs the formatting, lint and type checks. Lint warnings count as errors. `pnpm run format` fixes formatting.

```bash
pnpm run test
```

This runs the unit and integration tests once with Vitest. They need no backend or network. `pnpm run test:watch` runs
them again on every change. Test files sit next to the code they cover, for example `src/theme.test.ts`.

Integration tests open whole pages, in the browser and on the server, with a fake catalog from `src/test/`. A request
the real API would not accept fails the test.

```bash
pnpm run test:coverage
```

This runs the same tests and fails when coverage drops below 80% of lines, statements or functions, or 70% of branches.
The limits are in `vitest.config.ts`. `coverage/index.html` shows which lines are not covered.

`pnpm install` sets up two git hooks: `pnpm run check` runs before each commit and `pnpm run test` before each push.

GitHub runs `pnpm run check`, the tests with coverage, both builds and the end-to-end tests on every pull request, see
`.github/workflows/ci.yml`. The `ci` job passes only when all other jobs pass, so add new jobs to its `needs` list.

## End-to-end tests

```bash
pnpm exec playwright install --only-shell chromium # once
pnpm run test:e2e
```

This builds the app, serves it with `vite preview` and opens it in Chromium. The backend is not needed: `e2e/stub` is a
small local catalog with made-up products, used by both server rendering and the browser. A test fails if the page logs
an error or calls any other host.

The tests use ports 4273 and 4287, so a running dev server can stay open. They replace the build in
`.cloudflare/output`. After a failure, `pnpm exec playwright show-report` opens the report with traces.

They run on pull requests, not in the git hooks.

## Demo stores

`public/demo-stores` has the logos of the made-up stores and the page their links open. The tests use them, and so does
the demo data in the backend (`data/demo-stores.json`).

## Branches and pull requests

Work on a branch and open a pull request into `dev`. Changes reach `main` by a pull request from `dev`.

The GitHub ruleset `require ci` covers both branches: direct pushes are rejected, and a pull request can be merged only
after the `ci` job passes. No approval is needed. Repository admins can change it in Settings > Rules > Rulesets.

## Deploy

Production publishes the coming-soon page to https://agoralane.com/:

```bash
pnpm run deploy
```

The Marketplace app is deployed to https://dev.agoralane.com/ and calls https://api-dev.agoralane.com:

```bash
pnpm run deploy:dev
```
