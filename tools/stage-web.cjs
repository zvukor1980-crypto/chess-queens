const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const target = path.resolve(root, process.argv[2] || 'www');
const allowed = [path.join(root, 'www'), path.join(root, 'android/app/src/main/assets')];
if (!allowed.includes(target)) throw new Error('Unexpected staging directory: ' + target);
fs.mkdirSync(target, { recursive: true });
for (const file of ['index.html','style.css','v2.css','v3.css','royal-club.css','pieces.js','chess.js','engine.js',
  'engine-worker.js','audio.js','app.js','royal-club.js','royal-engine.js','service-worker.js','manifest.webmanifest',
  'icons','club','stockfish']) {
  fs.cpSync(path.join(root, file), path.join(target, file), { recursive: true });
}
