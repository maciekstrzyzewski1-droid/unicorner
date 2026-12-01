// Kontrola zbudowanego dist/ pod Cloudflare Workers Static Assets.
// Użycie (z korzenia repo): node narzedzia/hosting/sprawdz.mjs dist
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { regulyPrzekierowan } from '../../src/lib/hosting-reguly.mjs';

const MAKS_PLIKOW = 20_000;          // limit Workers Static Assets: mniej niż 20 000 plików
const MAKS_ROZMIAR = 26_214_400;     // 25 MiB na plik
const MAKS_REGUL = 2000;             // limit reguł statycznych w _redirects
const MAKS_REGUL_NAGLOWKOW = 100;    // limit reguł (ścieżek) w _headers
const BEZPIECZNA_SCIEZKA = /^[A-Za-z0-9._\/-]+$/;

// pliki: [{ sciezka, rozmiar }] względem dist/; redirects/headers: treść pliku albo null;
// wrangler: obiekt z wrangler.jsonc. Zwraca listę błędów (pusta = OK).
export function sprawdzDist({ pliki, redirects, headers, wrangler }) {
  const bledy = [];
  const sciezki = pliki.map((p) => p.sciezka);
  const html = sciezki.filter((s) => s.endsWith('.html'));

  if (redirects === null) {
    bledy.push('brak dist/_redirects');
  } else {
    if (redirects !== regulyPrzekierowan(html)) bledy.push('dist/_redirects nie zgadza się ze stronami HTML w dist/ (nieaktualne reguły)');
    const reguly = redirects.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#')).length;
    if (reguly > MAKS_REGUL) bledy.push(`dist/_redirects ma ${reguly} reguł, limit to ${MAKS_REGUL}`);
  }
  if (headers === null) {
    bledy.push('brak dist/_headers');
  } else {
    const regulyNaglowkow = headers.split('\n').filter((l) => l.trim() && !/^\s/.test(l) && !l.startsWith('#')).length;
    if (regulyNaglowkow > MAKS_REGUL_NAGLOWKOW) bledy.push(`dist/_headers ma ${regulyNaglowkow} reguł, limit to ${MAKS_REGUL_NAGLOWKOW}`);
  }
  for (const wymagany of ['404.html', 'index.html']) {
    if (!sciezki.includes(wymagany)) bledy.push(`brak dist/${wymagany}`);
  }
  if (pliki.length >= MAKS_PLIKOW) bledy.push(`dist/ ma ${pliki.length} plików, limit to mniej niż ${MAKS_PLIKOW}`);
  for (const p of pliki) {
    if (p.rozmiar > MAKS_ROZMIAR) bledy.push(`plik ${p.sciezka} ma ${p.rozmiar} B, limit to ${MAKS_ROZMIAR} B (25 MiB)`);
  }
  for (const s of html) {
    if (!BEZPIECZNA_SCIEZKA.test(s)) bledy.push(`ścieżka strony ${s} zawiera znaki spoza [A-Za-z0-9._/-]`);
  }
  const assets = wrangler?.assets ?? {};
  if (assets.html_handling !== 'none') bledy.push('wrangler.jsonc: assets.html_handling musi być "none"');
  if (assets.not_found_handling !== '404-page') bledy.push('wrangler.jsonc: assets.not_found_handling musi być "404-page"');
  if (assets.directory !== './dist') bledy.push('wrangler.jsonc: assets.directory musi być "./dist"');
  if ('binding' in assets) bledy.push('wrangler.jsonc: assets.binding nie może być ustawione (Worker bez skryptu)');
  if (wrangler && 'main' in wrangler) bledy.push('wrangler.jsonc: nie może mieć pola "main" (Worker bez skryptu)');
  return bledy;
}

async function czytajLubNull(sciezka) {
  try {
    return await readFile(sciezka, 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
}

// Usuwa tylko komentarze całoliniowe (`//` jako pierwsze znaki wiersza); to nie jest pełny parser JSONC.
export function parsujWrangler(tekst) {
  return JSON.parse(tekst.split('\n').filter((l) => !l.trimStart().startsWith('//')).join('\n'));
}

async function wczytaj(katalog) {
  const wpisy = await readdir(katalog, { recursive: true, withFileTypes: true });
  const pliki = [];
  for (const w of wpisy) {
    if (!w.isFile()) continue;
    const pelna = join(w.parentPath, w.name);
    const sciezka = relative(katalog, pelna).split('\\').join('/');
    pliki.push({ sciezka, rozmiar: (await stat(pelna)).size });
  }
  const wrangler = parsujWrangler(await readFile('wrangler.jsonc', 'utf8'));
  return {
    pliki,
    redirects: await czytajLubNull(join(katalog, '_redirects')),
    headers: await czytajLubNull(join(katalog, '_headers')),
    wrangler,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const katalog = process.argv[2];
  if (!katalog) {
    console.error('użycie: node narzedzia/hosting/sprawdz.mjs <katalog dist>');
    process.exit(2);
  }
  let dane;
  try {
    dane = await wczytaj(katalog.replace(/[\\/]+$/, ''));
  } catch (e) {
    console.error(`hosting: BŁĄD: nie można wczytać ${katalog} lub wrangler.jsonc: ${e.message}`);
    process.exit(1);
  }
  const bledy = sprawdzDist(dane);
  if (bledy.length) {
    for (const b of bledy) console.error(`hosting: BŁĄD: ${b}`);
    process.exit(1);
  }
  console.log(`hosting: ${katalog} OK (${dane.pliki.length} plików)`);
}
