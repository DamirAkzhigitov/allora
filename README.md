# Allora

Marketplace storefront.

## Local

Start the backend first (`npm run dev` in `../backend`), then:

```bash
pnpm install
pnpm run dev
```

The app runs in the Cloudflare Vite dev server on http://localhost:5173. Server rendering reads the catalog from the local `allora-backend-dev` Worker. The two find each other through `CLOUDFLARE_DEV_REGISTRY_PATH`, which both `dev` scripts set to `../.dev-registry`, so keep `frontend/` and `backend/` side by side.

Requests made in the browser go to `VITE_API_URL`, or to https://api-dev.agoralane.com when it is not set. To use the local backend there too, copy `.env.example` to `.env`.

`pnpm run preview:cf` builds the app and serves the result locally. It needs the backend as well.

## Checks

```bash
pnpm run check
```

This runs the formatting, lint and type checks. Lint warnings count as errors. `pnpm run format` fixes formatting.

`pnpm install` sets up a git hook that runs the same command before each commit.

GitHub runs these checks and both builds on every pull request, see `.github/workflows/ci.yml`. The `ci` job passes only when all other jobs pass, so add new jobs to its `needs` list.

## Deploy

Production publishes the coming-soon page to https://agoralane.com/:

```bash
pnpm run deploy
```

The Marketplace app is deployed to https://dev.agoralane.com/ and calls https://api-dev.agoralane.com:

```bash
pnpm run deploy:dev
```
