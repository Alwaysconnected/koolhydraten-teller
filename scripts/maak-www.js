// Zet de bestanden voor de app klaar in www/ (die map wordt niet in git bewaard).
// Bron: src/ (app), data/nevo.json (NEVO-online, RIVM) en de ZXing-scanner uit node_modules.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const www = path.join(root, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(www);
const kopie = (van, naar) => { fs.copyFileSync(path.join(root, van), path.join(www, naar)); console.log(van + ' -> www/' + naar); };
kopie('src/index.html', 'index.html');
kopie('src/kh-core.js', 'kh-core.js');
kopie('data/nevo.json', 'nevo.json');
kopie('node_modules/@zxing/library/umd/index.min.js', 'zxing.min.js');
