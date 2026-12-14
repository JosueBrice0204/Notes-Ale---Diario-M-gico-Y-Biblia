const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const WWW = path.join(ROOT, 'www');

const FILES_TO_COPY = [
  'index.html',
  'descargar.html',
  'manifest.json',
  'version.json',
  'sw.js'
];

const DIRS_TO_COPY = [
  'css',
  'js',
  'assets'
];

fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(WWW, { recursive: true });

for (const file of FILES_TO_COPY) {
  const src = path.join(ROOT, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(WWW, file));
  }
}

for (const dir of DIRS_TO_COPY) {
  const src = path.join(ROOT, dir);
  if (fs.existsSync(src)) {
    fs.cpSync(src, path.join(WWW, dir), { recursive: true });
  }
}

console.log('www/ preparado correctamente para Capacitor Android.');
