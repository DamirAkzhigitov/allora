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

## Translations

The UI uses `i18next` with `react-i18next`. Messages live in `src/i18n/locales/<locale>.json`. English is the default and the fallback for missing keys, and `en.json` types the keys passed to `t()`.

The locale comes from the URL: English has no prefix, Greek is under `/el`. Router links keep the prefix.

```tsx
const { t } = useTranslation()
return <h2>{t('home.browseByCategory')}</h2>
```

To add a locale, add it to `locales` in `src/i18n/locale.ts`, create its JSON file, and register the file in `messageLoaders` in `src/i18n/index.ts`.

## Checks

```bash
pnpm run typecheck
pnpm run lint
```

## Deploy

Production publishes the coming-soon page to https://agoralane.com/:

```bash
pnpm run deploy
```

The Marketplace app is deployed to https://dev.agoralane.com/ and calls https://api-dev.agoralane.com:

```bash
pnpm run deploy:dev
```
