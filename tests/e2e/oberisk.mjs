// Parcours Obérisk de bout en bout sur le fichier livré (file://).
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const file = pathToFileURL(path.join(root, 'dist/risk-studio.html')).href;
const shots = process.env.SHOTS_DIR;
const errors = [];
const requests = [];
const assert = (c, msg) => {
  if (!c) throw new Error('Échec : ' + msg);
  console.log('✓ ' + msg);
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));
page.on('request', (r) => !/^(file|data|blob):/.test(r.url()) && requests.push(r.url()));
const go = (s) => page.evaluate((s) => (location.hash = location.hash.replace(/\/[^/]*$/, '/' + s)), s);
const shot = async (name, locator) => shots && (await (locator ?? page).screenshot({ path: path.join(shots, name + '.png') }));

await page.goto(file);
await page.getByRole('button', { name: /étude d’exemple Obérisk/ }).click();
await page.getByRole('heading', { name: 'Tableau de bord' }).waitFor();
assert((await page.locator('.topbar-title').textContent()).includes('Obérisk'), 'étude d’exemple Obérisk chargée');
await shot('ob-dashboard');

for (const s of ['o1a', 'o1b', 'o1c', 'o1d', 'o1e', 'o2a', 'o2b', 'o3a', 'o3b', 'o3c', 'o3d', 'o4', 'o5a', 'o5b', 'o5c', 'o5d', 'o5e', 'ow3']) {
  await go(s);
  await page.waitForTimeout(150);
  const h = await page.locator('.page-head h2').first().textContent();
  assert(!!h, `page ${s} rendue (${h.trim()})`);
  if (['o1b', 'o1c', 'o2a', 'o3a', 'o3b', 'o4', 'o5b', 'o5c'].includes(s)) await shot('ob-' + s, page.locator('.figure').first());
}

// Glisser-déposer : déplacer une source de risque change sa vraisemblance.
await go('o2a');
await page.waitForTimeout(150);
const note = page.locator('.figure svg g.svg-drag').filter({ hasText: 'Virus générique' }).first();
const box = await note.boundingBox();
const before = await page.evaluate(() => document.body.innerText.match(/Virus générique · ([^\n]*)/)?.[1]);
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.down();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 200, { steps: 8 });
await page.mouse.up();
await page.waitForTimeout(150);
const after = await page.evaluate(() => document.body.innerText.match(/Virus générique · ([^\n]*)/)?.[1]);
assert(before !== after, `glisser-déposer d’une source de risque (${before} → ${after})`);
await page.keyboard.press('Control+z');
await page.waitForTimeout(150);
assert((await page.evaluate(() => document.body.innerText.match(/Virus générique · ([^\n]*)/)?.[1])) === before, 'annulation du déplacement en une seule étape');

// Rapport
await page.getByRole('link', { name: /Rapport/ }).click();
await page.locator('.report .cover').waitFor();
const sections = await page.locator('.report-section h2').allTextContents();
assert(sections.length === 9, `rapport Obérisk (${sections.length} sections)`);
assert((await page.locator('.report svg').count()) >= 14, 'affiches présentes dans le rapport');
assert(!(await page.locator('.report').textContent()).includes('Animateur Obérisk'), 'participants masqués par défaut dans le rapport');
await page.emulateMedia({ media: 'print' });
const pdf = await page.pdf({ format: 'A4', landscape: true });
assert(pdf.length > 50_000, `impression PDF (${Math.round(pdf.length / 1024)} ko)`);
if (shots) fs.writeFileSync(path.join(shots, 'ob-rapport.pdf'), pdf);

// Nouvelle étude Obérisk vide
await page.emulateMedia({ media: 'screen' });
await page.goto(file);
await page.locator('select').first().selectOption('oberisk');
await page.getByRole('button', { name: 'Créer l’étude' }).click();
await page.getByRole('heading', { name: 'Tableau de bord' }).waitFor();
await go('o1b');
await page.getByRole('button', { name: /Fonction \/ processus/ }).click();
await page.waitForTimeout(100);
await go('o1c');
await page.waitForTimeout(150);
assert((await page.locator('table tbody tr').count()) >= 2, 'événements redoutés générés depuis les besoins (D, I)');

assert(requests.length === 0, 'aucune requête réseau');
assert(errors.length === 0, `aucune erreur JavaScript ${errors.join(' | ')}`);
await browser.close();
console.log('Parcours Obérisk réussi.');
