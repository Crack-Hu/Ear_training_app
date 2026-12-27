// Build only the browser edition. The APK keeps using its bundled assets.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = dirname(fileURLToPath(import.meta.url));
const assets = join(web, '../app/src/main/assets');
const output = join(web, '../build/pages');
const files = {};
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function emit(name, bytes) {
  const path = join(output, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
  files[name] = hash(bytes);
  return name + '?v=' + files[name].slice(0, 16);
}

const browserFile = name => emit(name, readFileSync(join(web, name)));
const manifest = JSON.parse(readFileSync(join(web, 'manifest.webmanifest')));
for (const icon of manifest.icons) icon.src = browserFile(icon.src);

let html = readFileSync(join(assets, 'index.html'), 'utf8');
html = html.replace(/(src|href)="([\w./-]+\.(?:js|css))"/g, (_, attr, name) => {
  const url = emit(name, readFileSync(join(assets, name)));
  return `${attr}="${url}"`;
});
html = html.replace('</head>', `<link rel="manifest" href="${emit('manifest.webmanifest', JSON.stringify(manifest))}">
<link rel="apple-touch-icon" sizes="180x180" href="${browserFile('icon-180.png')}">
<link rel="icon" type="image/png" href="${manifest.icons[0].src}">
<meta name="apple-mobile-web-app-title" content="听阶">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
</head>`).replace('</body>', `<script src="${browserFile('register.js')}"></script>
</body>`);
emit('index.html', html);

// Only changed content should trigger an update, independent of the git revision.
const worker = readFileSync(join(web, 'sw.js'), 'utf8');
const list = JSON.stringify(files, null, 2);
const version = hash(list + worker).slice(0, 16);
writeFileSync(join(output, 'sw.js'),
  `const VERSION = "${version}";\nconst FILES = ${list};\n${worker}`);
console.log('听阶', version, Object.keys(files).length, 'offline resources');
