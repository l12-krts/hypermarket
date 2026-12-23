// Draws the web app's loyalty cards (frontend/src/components/CardArt.tsx) into assets/cards/*.png.
// Run again after changing that file: node scripts/render-cards.mjs   (needs Google Chrome and frontend/node_modules)
import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const CHROME = process.env.CHROME ?? {
  win32: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
}[process.platform] ?? 'google-chrome';

const frontend = resolve(import.meta.dirname, '../../frontend');
const out = resolve(import.meta.dirname, '../assets/cards');
const fromFrontend = createRequire(join(frontend, 'package.json'));
const load = (name) => import(pathToFileURL(fromFrontend.resolve(name)).href);
const url = (path) => pathToFileURL(join(frontend, path)).href;

const tmp = await mkdtemp(join(tmpdir(), 'cards-'));
const { createServer } = await load('vite');
const { createElement } = (await load('react')).default;
const { renderToStaticMarkup } = (await load('react-dom/server')).default;
const vite = await createServer({ root: frontend, configFile: false, cacheDir: join(tmp, 'vite'), appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, ws: false, watch: null } });

try {
  const { CardArt } = await vite.ssrLoadModule('/src/components/CardArt.tsx');
  const wallet = await readFile(join(frontend, 'src/pages/Wallet.tsx'), 'utf8');
  const chains = [...wallet.match(/CARD_CHAINS = \[(.*?)\]/s)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
  await mkdir(out, { recursive: true });

  const draw = async (chain) => {
    // The app writes the name on "other" itself, so it is drawn with a blank title.
    const svg = renderToStaticMarkup(createElement(CardArt, { chain, label: chain === 'other' ? '\u00a0' : undefined }))
      .replaceAll('href="/logos/', `href="${url('public/logos')}/`);
    const page = join(tmp, `${chain}.html`);
    await writeFile(page, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${url('node_modules/allo-gr/allo.css')}">
      <style>body{margin:0;overflow:hidden}svg{display:block;width:340px;height:214px}</style>${svg}`);
    await promisify(execFile)(CHROME, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${join(tmp, `chrome-${chain}`)}`,
      '--window-size=340,214', '--force-device-scale-factor=3', '--default-background-color=00000000', '--virtual-time-budget=3000',
      `--screenshot=${join(out, `${chain}.png`)}`, pathToFileURL(page).href,
    ]);
  };
  const queue = [...new Set([...chains, 'efresh'])];
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await draw(queue.shift()); }));
} finally {
  await vite.close();
  await rm(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
