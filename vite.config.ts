import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

/**
 * Politique de sécurité appliquée au fichier livré : tout est embarqué,
 * aucune connexion sortante n'est possible (connect-src 'none'), donc les
 * données de l'analyse ne peuvent pas quitter le poste.
 * Non appliquée en développement (le serveur Vite a besoin de websockets).
 */
const CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  'img-src data: blob:',
  'font-src data:',
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join('; ');

function renameOutput(): Plugin {
  return {
    name: 'rename-output',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = bundle['app.html'];
      if (html) {
        html.fileName = 'risk-studio.html';
      }
    },
  };
}

function csp(): Plugin {
  return {
    name: 'inject-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
    },
  };
}

export default defineConfig({
  plugins: [viteSingleFile(), csp(), renameOutput()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  base: './',
  server: { open: '/app.html' },
  build: {
    target: 'es2020',
    rollupOptions: { input: 'app.html' },
    outDir: 'dist',
    emptyOutDir: true,
  },
});
