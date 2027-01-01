import { readFileSync, statSync, existsSync } from 'node:fs';
import { dirname, resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const fail = (message) => errors.push(message);
const readJson = (path) => JSON.parse(readFileSync(resolve(root, path), 'utf8'));

const seed = readJson('catalog.seed.json');
if (!Array.isArray(seed)) fail('catalog.seed.json must contain an array');

const ids = new Set();
const coverFiles = new Map();

if (Array.isArray(seed)) {
  if (seed.length !== 70) fail(`expected 70 catalog entries, found ${seed.length}`);

  for (const [index, game] of seed.entries()) {
    const label = `catalog[${index}]${game?.id ? ` (${game.id})` : ''}`;
    if (!game || typeof game !== 'object') {
      fail(`${label}: entry must be an object`);
      continue;
    }

    for (const key of ['id', 'title', 'publisher', 'year', 'minPlayers', 'maxPlayers', 'playTimeMin', 'playTimeMax', 'categories', 'bggId', 'coverUrl', 'bggUrl']) {
      if (game[key] === undefined || game[key] === null || game[key] === '') fail(`${label}: missing ${key}`);
    }

    if (typeof game.id !== 'string' || !game.id.trim()) fail(`${label}: id must be a non-empty string`);
    else if (ids.has(game.id)) fail(`${label}: duplicate id "${game.id}"`);
    else ids.add(game.id);

    if (typeof game.title !== 'string' || !game.title.trim()) fail(`${label}: title must be a non-empty string`);
    if (typeof game.publisher !== 'string' || !game.publisher.trim()) fail(`${label}: publisher must be a non-empty string`);

    if (!Number.isInteger(game.year) || game.year < 1900 || game.year > 2027) fail(`${label}: year must be an integer from 1900–2027`);
    if (!Number.isInteger(game.minPlayers) || !Number.isInteger(game.maxPlayers) || game.minPlayers < 1 || game.maxPlayers < game.minPlayers || game.maxPlayers > 20) {
      fail(`${label}: invalid player range`);
    }
    if (!Number.isInteger(game.playTimeMin) || !Number.isInteger(game.playTimeMax) || game.playTimeMin < 1 || game.playTimeMax < game.playTimeMin || game.playTimeMax > 600) {
      fail(`${label}: invalid play-time range`);
    }

    if (!Array.isArray(game.categories) || game.categories.length < 2 || game.categories.length > 4) {
      fail(`${label}: categories must contain 2–4 entries`);
    } else {
      const normalized = game.categories.map((category) => String(category));
      if (new Set(normalized.map((category) => category.toLowerCase())).size !== normalized.length) {
        fail(`${label}: duplicate category`);
      }
      for (const category of normalized) {
        if (typeof category !== 'string' || !category.trim()) fail(`${label}: category must be a non-empty string`);
        else if (category !== category.trim()) fail(`${label}: category has leading/trailing whitespace: "${category}"`);
        else if (category.includes('  ')) fail(`${label}: category has a double space: "${category}"`);
        else if (category.charAt(0) !== category.charAt(0).toUpperCase()) fail(`${label}: category must start uppercase: "${category}"`);
        else if (/[\u0000-\u001f\u007f]/.test(category)) fail(`${label}: category contains a control character`);
      }
    }

    if (!Number.isInteger(game.bggId) || game.bggId <= 0) fail(`${label}: bggId must be a positive integer`);
    const expectedBggUrl = `https://boardgamegeek.com/boardgame/${game.bggId}`;
    if (game.bggUrl !== expectedBggUrl) fail(`${label}: bggUrl must be ${expectedBggUrl}`);

    if (typeof game.coverUrl !== 'string' || !game.coverUrl.startsWith('covers/') || game.coverUrl.includes('..')) {
      fail(`${label}: coverUrl must be a relative path under covers/`);
    } else {
      const coverPath = resolve(root, game.coverUrl);
      const relativePath = relative(root, coverPath);
      if (isAbsolute(game.coverUrl) || relativePath.startsWith('..') || !existsSync(coverPath)) {
        fail(`${label}: cover file is missing: ${game.coverUrl}`);
      } else if (statSync(coverPath).size < 1000) {
        fail(`${label}: cover file is too small to be a real image: ${game.coverUrl} (${statSync(coverPath).size} bytes)`);
      } else if (coverFiles.has(game.coverUrl)) {
        fail(`${label}: cover file reused by ${coverFiles.get(game.coverUrl)}: ${game.coverUrl}`);
      } else {
        coverFiles.set(game.coverUrl, game.id);
      }
    }

    if (!game.bggMetadata || typeof game.bggMetadata !== 'object') {
      fail(`${label}: missing bggMetadata`);
    } else {
      const meta = game.bggMetadata;
      if (typeof meta.title !== 'string' || !meta.title.trim()) fail(`${label}: bggMetadata.title must be a non-empty string`);
      if (!Array.isArray(meta.players) || meta.players.length !== 2 || !meta.players.every(Number.isInteger)) {
        fail(`${label}: bggMetadata.players must be a two-integer array`);
      }
      if (meta.time != null && (!Array.isArray(meta.time) || meta.time.length !== 2 || !meta.time.every(Number.isInteger))) {
        fail(`${label}: bggMetadata.time must be a two-integer array or null`);
      }
      if (meta.publisher != null && typeof meta.publisher !== 'string') fail(`${label}: bggMetadata.publisher must be a string when present`);
    }

    if ('editionNote' in game && (typeof game.editionNote !== 'string' || !game.editionNote.trim())) {
      fail(`${label}: editionNote must be a non-empty string when present`);
    }
    if ('dataNote' in game && (typeof game.dataNote !== 'string' || !game.dataNote.trim())) {
      fail(`${label}: dataNote must be a non-empty string when present`);
    }
  }
}

const catalogJs = readFileSync(resolve(root, 'catalog.js'), 'utf8');
const match = catalogJs.match(/^window\.CATALOG = (\[.*?\]);\s*$/s);
if (!match) {
  fail('catalog.js must be exactly `window.CATALOG = [...];`');
} else {
  let generated;
  try {
    generated = JSON.parse(match[1]);
  } catch {
    fail('catalog.js contains invalid JSON after `window.CATALOG =`');
  }
  if (generated && JSON.stringify(generated) !== JSON.stringify(seed)) {
    fail('catalog.js is out of sync with catalog.seed.json');
  }
}

const manifest = readJson('manifest.webmanifest');
for (const icon of manifest.icons || []) {
  if (!icon?.src || !existsSync(resolve(root, icon.src))) fail(`manifest icon is missing: ${icon?.src}`);
}

if (errors.length > 0) {
  console.error('Catalog validation failed:');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

const labels = new Set(seed.flatMap((game) => game.categories));
console.log(`Catalog OK: ${seed.length} entries, ${labels.size} category labels, ${coverFiles.size} cover files.`);