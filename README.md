# Allora

Marketplace storefront.

## Local

```bash
pnpm install
pnpm run dev
```

The Express server listens on http://localhost:5173. Point `VITE_API_URL` at the catalog API. For local backend work use `http://127.0.0.1:8787`.

## Deploy

Production publishes the coming-soon page to https://agoralane.com/:

```bash
pnpm run deploy
```

The Marketplace app is deployed to https://dev.agoralane.com/ and calls https://api-dev.agoralane.com:

```bash
pnpm run deploy:dev
```
