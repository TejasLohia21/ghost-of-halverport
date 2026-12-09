// Inlines map.json into src/game.html and writes index.html
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const map = fs.readFileSync(path.join(root, 'map.json'), 'utf8').trim();
const src = fs.readFileSync(path.join(root, 'src/game.html'), 'utf8');
if (!src.includes('__MAP__')) throw new Error('placeholder missing');
fs.writeFileSync(path.join(root, 'index.html'), src.replace('__MAP__', map));
console.log('index.html written', fs.statSync(path.join(root, 'index.html')).size, 'bytes');
