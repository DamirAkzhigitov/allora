import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const logPath = path.join(root, 'size-log.json');
const cloudflareAssets = '.cloudflare/output/v1/workers/default/assets';

const groups = {
    js: ['.js', '.mjs'],
    css: ['.css'],
    image: ['.webp', '.png', '.jpg', '.jpeg', '.gif', '.avif', '.svg', '.ico']
};

const arg = process.argv[2];
const rel = arg ?? (existsSync(path.join(root, 'dist/client')) ? 'dist/client' : cloudflareAssets);
const dir = path.resolve(root, rel);

if (!existsSync(dir)) {
    console.error(`No build output at ${rel}. Run pnpm run build or pnpm run build:cf first.`);
    process.exit(1);
}

const measured = measure(dir);
if (measured.total.raw === 0) {
    console.error(`No browser files in ${rel}.`);
    process.exit(1);
}

const log = existsSync(logPath) ? JSON.parse(readFileSync(logPath, 'utf8')) : { entries: [] };
const previous = [...log.entries].reverse().find((entry) => entry.target === rel);
log.entries.push({ at: new Date().toISOString(), target: rel, ...measured });
log.entries = log.entries.slice(-50);
writeFileSync(logPath, JSON.stringify(log, null, 4) + '\n');

const rows = [
    ['js', measured.js],
    ['css', measured.css]
];
if (measured.favicon.raw > 0 || previous?.favicon?.raw) rows.push(['favicon', measured.favicon]);
if (measured.image.raw > 0 || previous?.image?.raw) rows.push(['image', measured.image]);
rows.push(['total', measured.total]);

console.log(`Browser payload  ${rel}`);
console.log(`  ${''.padEnd(8)}${'raw'.padStart(10)}${'gzip'.padStart(10)}${'change'.padStart(10)}`);
for (const [label, size] of rows) {
    const delta = previous ? formatDelta(size.gzip - (previous[label]?.gzip ?? 0)) : 'first';
    console.log(
        `  ${label.padEnd(8)}${formatBytes(size.raw).padStart(10)}${formatBytes(size.gzip).padStart(10)}${delta.padStart(10)}`
    );
}
console.log('Recorded in size-log.json');

function measure(directory) {
    const totals = {
        js: empty(),
        css: empty(),
        favicon: empty(),
        image: empty(),
        total: empty()
    };

    for (const file of walk(directory)) {
        const group = groupOf(path.basename(file), file);
        if (!group) continue;
        const bytes = readFileSync(file);
        const gzip = gzipSync(bytes).length;
        totals[group].raw += bytes.length;
        totals[group].gzip += gzip;
        totals.total.raw += bytes.length;
        totals.total.gzip += gzip;
    }

    return totals;
}

function walk(directory) {
    const files = [];
    for (const name of readdirSync(directory)) {
        const full = path.join(directory, name);
        if (statSync(full).isDirectory()) files.push(...walk(full));
        else files.push(full);
    }
    return files;
}

function groupOf(name, file) {
    if (
        name === 'favicon.ico' ||
        name === 'favicon-16x16.png' ||
        name === 'favicon-32x32.png' ||
        name === 'apple-touch-icon.png' ||
        name === 'android-chrome-192x192.png' ||
        name === 'android-chrome-512x512.png' ||
        name === 'site.webmanifest'
    ) {
        return 'favicon';
    }
    const ext = path.extname(file);
    for (const [group, extensions] of Object.entries(groups)) {
        if (extensions.includes(ext)) return group;
    }
    return null;
}

function empty() {
    return { raw: 0, gzip: 0 };
}

function formatBytes(bytes) {
    if (Math.abs(bytes) < 1000) return `${bytes} B`;
    return `${(bytes / 1000).toFixed(1)} KB`;
}

function formatDelta(bytes) {
    if (bytes === 0) return '0';
    return `${bytes > 0 ? '+' : '-'}${formatBytes(Math.abs(bytes))}`;
}
