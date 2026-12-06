import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('.', import.meta.url));
const docs = join(root, 'docs');
const outputAssets = join(docs, 'assets');
const config = { absWorkingDir: root, bundle: true, jsx: 'automatic', write: false,
  define: { 'process.env.NODE_ENV': '"production"' } };
const client = { ...config, entryPoints: { app: 'src/main.jsx' }, target: ['es2022', 'safari16'],
  minify: true, legalComments: 'eof' };

const names = ['hero', 'about', 'services', 'projects'];
const heroWidths = [480, 768, 1080];
const webpName = (name, width) => width ? `${name}-${width}.webp` : `${name}.webp`;
const pngName = name => name === 'hero' ? 'hero-legacy.png' : `${name}.png`;
const assetNames = [...names.map(pngName), ...names.slice(1).map(name => webpName(name)),
  ...heroWidths.map(width => webpName('hero', width))];

const [browser, portable, server, imageBytes, licenses] = await Promise.all([
  build({ ...client, outdir: 'docs/assets', format: 'esm', splitting: true, entryNames: '[name]-[hash]',
    chunkNames: '[name]-[hash]', assetNames: '[name]-[hash]', loader: { '.woff2': 'file' }, metafile: true }),
  build({ ...client, outdir: 'dist', format: 'iife', loader: { '.woff2': 'dataurl' } }),
  build({ ...config, platform: 'node', format: 'cjs', loader: { '.css': 'empty' },
    stdin: { sourcefile: 'render.jsx', resolveDir: root, loader: 'jsx', contents: `
      import { renderToString } from 'react-dom/server';
      import App, { heroSizes } from './src/App.jsx';
      export { heroSizes };
      export default sources => renderToString(<App sources={sources} />);
    ` } }),
  Promise.all(assetNames.map(async name => [name, await readFile(join(root, 'src', 'assets', name))])).then(Object.fromEntries),
  Promise.all(['REACT-BITS-LICENSE.txt', 'src/fonts/anton-OFL.txt', 'src/fonts/dm-sans-OFL.txt']
    .map(file => readFile(join(root, file), 'utf8')))
]);

const output = new Map(browser.outputFiles.map(file => [basename(file.path), file.contents]));
const imageUrls = Object.fromEntries(Object.entries(imageBytes).map(([name, bytes]) => {
  const ext = extname(name);
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 10);
  const filename = `${basename(name, ext)}-${hash}${ext}`;
  output.set(filename, bytes);
  return [name, `assets/${filename}`];
}));

const webSources = Object.fromEntries(names.map(name => [name, {
  src: imageUrls[pngName(name)],
  webp: name === 'hero' ? heroWidths.map(width => `${imageUrls[webpName('hero', width)]} ${width}w`).join(', ') : imageUrls[webpName(name)]
}]));
const portableSources = Object.fromEntries(names.map(name => [name, {
  src: `data:image/webp;base64,${imageBytes[webpName(name, name === 'hero' ? 768 : undefined)].toString('base64')}`
}]));

const renderPath = join(root, `.render-${process.pid}.cjs`);
let webMarkup, portableMarkup, heroSizes;
await writeFile(renderPath, server.outputFiles[0].text);
try {
  const render = createRequire(import.meta.url)(renderPath);
  heroSizes = render.heroSizes;
  webMarkup = render.default(webSources);
  portableMarkup = render.default(portableSources);
} finally {
  await unlink(renderPath);
}

function document({ head, markup, scripts, notices }) {
  return `<!doctype html>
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
${head}
</head>
<body id="top">
  <div id="root">${markup}</div>
${scripts}
${notices}
</body>
</html>\n`;
}

const [appJs, { cssBundle }] = Object.entries(browser.metafile.outputs)
  .find(([path, meta]) => path.endsWith('.js') && meta.entryPoint === 'src/main.jsx');
const headingFont = [...output.keys()].find(name => /^anton-.*\.woff2$/.test(name));
const webHtml = document({
  head: `  <link rel="preload" as="image" type="image/webp" imagesrcset="${webSources.hero.webp}" imagesizes="${heroSizes}" fetchpriority="high">
  <link rel="preload" as="font" type="font/woff2" href="assets/${headingFont}" crossorigin>
  <link rel="stylesheet" href="assets/${basename(cssBundle)}">
  <script type="module" src="assets/${basename(appJs)}"></script>`,
  markup: webMarkup, scripts: '', notices: '  <!-- Third-party notices are distributed in assets/licenses.txt. -->'
});

const portableFiles = Object.fromEntries(portable.outputFiles.map(file => [basename(file.path), file.text]));
const notice = licenses.map(license => license.replaceAll('--', '- -')).join('\n\n');
const portableHtml = document({
  head: `  <style>${portableFiles['app.css']}</style>`, markup: portableMarkup,
  scripts: `  <script>${portableFiles['app.js'].replace(/<\/script/gi, '<\\/script')}</script>`,
  notices: `  <!-- Third-party license notices\n${notice}\n  -->`
});

output.set('licenses.txt', licenses.join('\n\n'));
await mkdir(outputAssets, { recursive: true });
await mkdir(join(root, 'dist'), { recursive: true });
await Promise.all([...output].map(([name, bytes]) => writeFile(join(outputAssets, name), bytes)));
await writeFile(join(docs, 'index.html'), webHtml);
await writeFile(join(root, 'dist', 'SEBASTY.html'), portableHtml);

for (const name of await readdir(outputAssets)) {
  if (!output.has(name) && /-(?:[A-Z0-9]{8}|[a-f0-9]{10})\.(?:css|js|woff2|webp|png)$/.test(name)) {
    await unlink(join(outputAssets, name));
  }
}

console.log(`Built docs/index.html (${(Buffer.byteLength(webHtml) / 1024).toFixed(1)} KiB) and dist/SEBASTY.html (${(Buffer.byteLength(portableHtml) / 1024).toFixed(1)} KiB)`);
