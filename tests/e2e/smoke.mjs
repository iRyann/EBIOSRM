// Parcours de bout en bout sur le fichier livré, ouvert en file:// (sans serveur).
// Usage : npm run build && npm run test:e2e
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

// Playwright : dépendance du projet ou installation globale.
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const file = pathToFileURL(path.join(root, 'dist/risk-studio.html')).href;
const shots = process.env.SHOTS_DIR;
const errors = [];
const requests = [];

const browser = await chromium.launch();
const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));
page.on('request', (r) => !r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('blob:') && requests.push(r.url()));

const shot = async (name) => shots && (await page.screenshot({ path: path.join(shots, name + '.png'), fullPage: false }));
const assert = (c, msg) => {
  if (!c) throw new Error('Échec : ' + msg);
  console.log('✓ ' + msg);
};

await page.goto(file);
await page.getByRole('heading', { name: 'Risk Studio' }).waitFor();
assert(true, 'accueil affiché en file://');
await shot('01-accueil');

// Étude d'exemple
await page.getByRole('button', { name: /étude d’exemple EBIOS RM/ }).click();
await page.getByRole('heading', { name: 'Tableau de bord' }).waitFor();
assert(true, 'étude d’exemple chargée');
await shot('02-tableau-de-bord');

const steps = ['1a', '1b', '1c', '1d', '2a', '2b', '2c', '3a', '3b', '3c', '4a', '4b', '5a', '5b', '5c', '5d', '5e', '5f', 'settings-scales', 'w3', 'info', 'sessions', 'comments'];
for (const s of steps) {
  await page.evaluate((s) => (location.hash = location.hash.replace(/\/[^/]*$/, '/' + s)), s);
  await page.waitForTimeout(120);
  const h = await page.locator('.page-head h2').first().textContent();
  assert(!!h, `page ${s} rendue (${h?.trim()})`);
  if (['1c', '2b', '3a', '3b', '4a', '5a', '5c', '5d'].includes(s)) await shot('step-' + s);
}

// Vérifie les calculs de l'exemple : vraisemblance du scénario détaillé = V3 (guide p. 67), 5 risques.
await page.evaluate(() => (location.hash = location.hash.replace(/\/[^/]*$/, '/5a')));
await page.waitForTimeout(150);
const riskRows = await page.locator('.table tbody tr').filter({ hasText: /^R\d/ }).count();
assert(riskRows === 5, `5 scénarios de risque (trouvé ${riskRows})`);
const r1 = await page.locator('tr', { hasText: 'R1' }).first().textContent();
assert(/V3/.test(r1 ?? ''), 'R1 : vraisemblance V3 calculée depuis le graphe d’attaque');
const r3 = await page.locator('tr', { hasText: 'R3' }).first().textContent();
assert(/V4/.test(r3 ?? '') && /G3/.test(r3 ?? ''), 'R3 : G3 × V4');

// Saisie + annuler/rétablir
await page.evaluate(() => (location.hash = location.hash.replace(/\/[^/]*$/, '/1a')));
const obj = page.getByLabel('Objectifs de l’étude').or(page.locator('textarea').nth(1));
const before = await obj.inputValue();
await obj.fill(before + ' TEST');
await page.waitForTimeout(100);
await page.keyboard.press('Control+z');
await page.waitForTimeout(100);
assert((await obj.inputValue()) === before, 'annuler (Ctrl+Z) restaure la saisie');

// Rapport
await page.getByRole('link', { name: /Rapport/ }).click();
await page.locator('.report .cover').waitFor();
const sections = await page.locator('.report-section h2').allTextContents();
assert(sections.length >= 9, `rapport généré (${sections.length} sections)`);
assert((await page.locator('.report svg').count()) >= 8, 'figures présentes dans le rapport');
await shot('rapport');
await page.emulateMedia({ media: 'print' });
const pdf = await page.pdf({ format: 'A4' });
assert(pdf.length > 50_000, `impression PDF (${Math.round(pdf.length / 1024)} ko)`);
if (shots) fs.writeFileSync(path.join(shots, 'rapport.pdf'), pdf);
await page.emulateMedia({ media: 'screen' });

// Export JSON puis réimport
await page.getByRole('link', { name: /Retour/ }).click();
await page.getByRole('heading', { name: 'Tableau de bord' }).waitFor();
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Exporter/ }).click()]);
const tmp = await dl.path();
const json = JSON.parse(fs.readFileSync(tmp, 'utf8'));
assert(json.format === 'risk-studio/study' && json.study.methodId === 'ebios-rm', 'export JSON versionné');

await page.getByRole('link', { name: /Risk Studio/ }).click();
await page.getByRole('heading', { name: 'Risk Studio' }).waitFor();
page.once('dialog', (d) => d.dismiss()); // importer une copie
const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: /Importer/ }).click()]);
await chooser.setFiles(tmp);
await page.getByRole('heading', { name: 'Tableau de bord' }).waitFor();
assert((await page.locator('.topbar-title').textContent())?.includes('(copie)'), 'réimport en copie');

// Persistance après rechargement
await page.reload();
await page.getByRole('heading', { name: 'Tableau de bord' }).waitFor();
assert(true, 'étude rouverte après rechargement (stockage local)');

// Import d'un fichier piégé : le texte ne doit jamais être interprété comme du HTML
json.study.id = 'study_xss';
json.study.title = '<img src=x onerror="window.__pwned=1">';
json.study.data.missions[0].name = '<script>window.__pwned=1</script>';
const evil = path.join(path.dirname(tmp), 'evil.json');
fs.writeFileSync(evil, JSON.stringify(json));
await page.getByRole('link', { name: /Risk Studio/ }).click();
const [chooser2] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: /Importer/ }).click()]);
await chooser2.setFiles(evil);
await page.getByRole('heading', { name: 'Tableau de bord' }).waitFor();
await page.evaluate(() => (location.hash = location.hash.replace(/\/[^/]*$/, '/1b')));
await page.waitForTimeout(200);
assert(!(await page.evaluate(() => window.__pwned)), 'contenu importé non interprété (pas d’injection)');

assert(requests.length === 0, `aucune requête réseau (${requests.join(', ')})`);
assert(errors.length === 0, `aucune erreur JavaScript ${errors.join(' | ')}`);
await browser.close();
console.log('Parcours de bout en bout réussi.');
