const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const target = path.resolve(root, process.argv[2] || 'www');
const allowed = [path.join(root, 'www'), path.join(root, 'android/app/src/main/assets')];
if (!allowed.includes(target)) throw new Error('Unexpected staging directory: ' + target);
fs.mkdirSync(target, { recursive: true });
for (const file of ['index.html','style.css','v2.css','v3.css','royal-club.css','royal-menu.css','pieces.js','chess.js','engine.js',
  'engine-worker.js','audio.js','app.js','royal-club.js','royal-engine.js','service-worker.js','manifest.webmanifest',
  'icons','club','stockfish']) {
  fs.cpSync(path.join(root, file), path.join(target, file), { recursive: true });
}

const mediaDirectory = path.join(target, 'private-media');
const reward = process.env.ROYAL_REWARD_FILE;
if (reward) {
  const input = path.resolve(reward);
  if (!fs.statSync(input).isFile() || path.extname(input).toLowerCase() !== '.mp4') throw new Error('ROYAL_REWARD_FILE must be an MP4');
  fs.mkdirSync(mediaDirectory, { recursive: true });
  fs.copyFileSync(input, path.join(mediaDirectory, 'reward.mp4'));
  const index = path.join(target, 'index.html');
  const page = fs.readFileSync(index, 'utf8');
  fs.writeFileSync(index, page.replace('</head>', '<meta name="royal-bundled-reward" content="private-media/reward.mp4">\n</head>'));
} else {
  fs.rmSync(path.join(mediaDirectory, 'reward.mp4'), { force: true });
}
