import { readFile, writeFile, mkdir, unlink } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('.', import.meta.url));
const config = { absWorkingDir: root, bundle: true, jsx: 'automatic', write: false,
  define: { 'process.env.NODE_ENV': '"production"' } };

const [browser, server, assets, licenses] = await Promise.all([
  build({ ...config, entryPoints: { app: 'src/main.jsx' }, outdir: 'docs', format: 'iife',
    target: ['es2022', 'safari16'], loader: { '.woff2': 'dataurl' }, minify: true, legalComments: 'eof' }),
  build({ ...config, platform: 'node', format: 'cjs', loader: { '.css': 'empty' },
    stdin: { sourcefile: 'render.jsx', resolveDir: root, loader: 'jsx', contents: `
      import { renderToString } from 'react-dom/server';
      import App from './src/App.jsx';
      export default sources => renderToString(<App sources={sources} />);
    ` } }),
  Promise.all(['hero', 'about', 'services', 'projects'].map(async name => {
    const bytes = await readFile(join(root, 'src', 'assets', `${name}.png`));
    return [name, `data:image/png;base64,${bytes.toString('base64')}`];
  })),
  Promise.all(['REACT-BITS-LICENSE.txt', 'src/fonts/anton-OFL.txt', 'src/fonts/dm-sans-OFL.txt']
    .map(file => readFile(join(root, file), 'utf8')))
]);

const renderPath = join(root, `.render-${process.pid}.cjs`);
let markup;
await writeFile(renderPath, server.outputFiles[0].text);
try {
  const require = createRequire(import.meta.url);
  markup = require(renderPath).default(Object.fromEntries(assets));
} finally {
  await unlink(renderPath);
}

const files = Object.fromEntries(browser.outputFiles.map(file => [basename(file.path), file.text]));
const notices = licenses.map(license => license.replaceAll('--', '- -')).join('\n\n');
const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#080808">
  <meta name="description" content="SEBASTY is the portfolio of Alisher Rakhmatov, an entrepreneur, athlete, and content creator from Tajikistan.">
  <meta property="og:type" content="website">
  <meta property="og:title" content="SEBASTY — Alisher Rakhmatov">
  <meta property="og:description" content="Independent and multidisciplinary. Projects across business, sport, and media.">
  <title>SEBASTY — Alisher Rakhmatov</title>
  <style>${files['app.css']}</style>
</head>
<body id="top">
  <div id="root">${markup}</div>
  <script>${files['app.js'].replace(/<\/script/gi, '<\\/script')}</script>
  <!-- Third-party license notices\n${notices}\n  -->
</body>
</html>\n`;

await mkdir(join(root, 'docs'), { recursive: true });
await writeFile(join(root, 'docs', 'index.html'), html);
console.log(`Built docs/index.html (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MiB)`);
