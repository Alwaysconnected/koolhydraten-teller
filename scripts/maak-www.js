// Zet de bestanden voor de app klaar in www/ (die map wordt niet in git bewaard).
// Bron: src/ (app), data/nevo.json (NEVO-online, RIVM) en de ZXing-scanner uit node_modules.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const www = path.join(root, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(www);
const kopie = (van, naar) => { fs.copyFileSync(path.join(root, van), path.join(www, naar)); console.log(van + ' -> www/' + naar); };
// index.html met het versienummer uit package.json
const versie = require(path.join(root, 'package.json')).version.replace(/\.0$/, '');
fs.writeFileSync(path.join(www, 'index.html'), fs.readFileSync(path.join(root, 'src/index.html'), 'utf8').split('__VERSIE__').join(versie));
console.log('src/index.html -> www/index.html (versie ' + versie + ')');
kopie('src/kh-core.js', 'kh-core.js');
kopie('data/nevo.json', 'nevo.json');
kopie('data/portie.json', 'portie.json');
kopie('assets/logo-512.png', 'icoon.png');
kopie('node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2', 'nunito.woff2');  // letter Nunito (SIL Open Font License)
kopie('node_modules/@fontsource-variable/nunito/files/nunito-latin-ext-wght-normal.woff2', 'nunito-ext.woff2');  // zelfde letter, voor de ƒ in de makersnaam
kopie('node_modules/@zxing/library/umd/index.min.js', 'zxing.min.js');
