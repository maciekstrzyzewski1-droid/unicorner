// Reguły `_redirects` dla Cloudflare Workers Static Assets, generowane przy buildzie.
//
// Build Astro ma `format: 'file'` (strony to `foo.html`), a GitHub Pages sam obsługiwał `/foo`.
// Na Cloudflare `/foo` trzeba przekierować (301) na `/foo.html`. Reguły są statyczne (bez `:` i `*`),
// bo wielkość liter w ścieżkach ma znaczenie (np. `/Statystyka_Navoica_Egzamin`).
import { readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const NAGLOWEK = '# generowane przy buildzie: src/lib/hosting-reguly.mjs';
const POMIJANE = new Set(['index.html', '404.html']);

// plikiHtml: ścieżki względem dist/, z ukośnikami `/`. Pliki bez końcówki .html są pomijane.
export function regulyPrzekierowan(plikiHtml) {
  const strony = plikiHtml
    .filter((p) => p.endsWith('.html') && !POMIJANE.has(p))
    .map((p) => `/${p.slice(0, -'.html'.length)} /${p} 301`)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  // Reguła `/ /index.html 200` działa tylko przy assets.html_handling: "none" (przy innych trybach Cloudflare
  // odrzuca ją jako pętlę); narzedzia/hosting/sprawdz.mjs pilnuje tego ustawienia.
  return [NAGLOWEK, '/ /index.html 200', '/index / 301', ...strony].join('\n') + '\n';
}

export const przekierowania = {
  name: 'hosting-przekierowania',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const root = fileURLToPath(dir);
      const wpisy = await readdir(root, { recursive: true });
      const pliki = wpisy.map((p) => p.split('\\').join('/')).filter((p) => p.endsWith('.html'));
      const tresc = regulyPrzekierowan(pliki);
      await writeFile(join(root, '_redirects'), tresc);
      logger.info(`_redirects: ${tresc.split('\n').filter((l) => l && !l.startsWith('#')).length} reguł`);
    },
  },
};
