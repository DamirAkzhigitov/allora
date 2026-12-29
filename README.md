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

The browser asks the storefront's own address for products, for example http://localhost:5173/api/health/. The
storefront Worker passes those requests on to the backend, see [API](#api). There is no address to configure: an old
`.env` with `VITE_API_URL` has no effect and can be deleted.

To work without the backend and its remote database, run `pnpm run stub` instead of the backend. It serves the made-up
products of the end-to-end tests from `e2e/stub`. Run one or the other, both use the same Worker name.

`pnpm run preview:cf` builds the app and serves the result locally. It needs the backend or the stub as well.

## API

The backend has no public address. `worker/api.ts` is the only way in, for browsers now and for the apps later:

- Only the methods and paths in its `ROUTES` list are passed on. A new backend route stays private until it is added
  there.
- Requests are passed on without the visitor's headers, and answers are sent without the backend's headers. Nothing is
  cached. Only `POST /api/counts/` passes on a body, see [Counting](#counting).
- Each visitor may send 120 read requests and 10 live checks a minute. A list counts once for every 20 products asked
  for, so `limit=100` counts as 5. Over the limit the answer is 429, and the page asks the visitor to wait a minute.
- A visitor is an IPv4 address or an IPv6 /64 network. Requests without an address share one limit.
- Opening pages is not limited here, so search engines can read everything.

The limits are in `cloudflare.config.ts` and also work locally. Cloudflare counts them separately in each of its
locations, and not exactly. `backend/plans/protect-catalog-api.md` explains the design.

## Counting

`src/api/counts.ts` tells the backend when a product's list of stores is shown, a store is opened, or Find deal is
opened. The backend adds them to daily totals, which are the numbers in the stores' monthly reports.

- The browser sends each of them once until the page is reloaded, as a beacon, so links open at once.
- `worker/counts.ts` drops bots, counts from other sites, and repeats within a minute (`REPEAT_LIMIT`). It passes on the
  event, the product and the offer, and nothing about the visitor. Do not add anything about visitors, also not to logs.
- To keep your own visits out, open `/privacy` in each browser you use and tick "Do not count my visits in this
  browser". Browsers driven by a program, such as in the end-to-end tests, are left out as well.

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
small local catalog with made-up products. A test fails if the page logs an error or calls any other host. Each test is
a new visitor, so that the tests do not use up each other's request limit.

The tests use ports 4273 and 4287, so a running dev server can stay open. Stop `pnpm run stub`, which uses 4287 too.
They replace the build in `.cloudflare/output`. After a failure, `pnpm exec playwright show-report` opens the report with traces.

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

The Marketplace app is deployed to https://dev.agoralane.com/ and reaches the `allora-backend-dev` Worker through its
`CATALOG` binding:

```bash
pnpm run deploy:dev
```

When the app replaces the coming-soon page, the production part of `cloudflare.config.ts` needs the same bindings:
`CATALOG` pointing to `allora-backend`, and `API_LIMIT`, `CHECK_LIMIT` and `REPEAT_LIMIT` with namespace numbers of
their own.
