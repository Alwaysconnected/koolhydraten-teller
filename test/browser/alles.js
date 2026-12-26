// Draait alle browsertests tegen www/ (eerst: npm run www). Gebruik: npm run test:browser [naam van een test]
// Een test die mislukt krijgt één tweede kans; mislukt hij weer, dan stopt de bouw.
const { spawn } = require('child_process');
const fs = require('fs'), http = require('http'), path = require('path');
const root = path.join(__dirname, '..', '..'), www = path.join(root, 'www');
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, a) => {
  const f = path.join(www, path.normalize(decodeURIComponent(q.url.split(/[?#]/)[0])));
  if (!f.startsWith(www) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { a.writeHead(404); a.end(); return; }
  a.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a);
});
const draai = naam => new Promise(klaar => {
  let uit = ''; const p = spawn(process.execPath, [path.join(__dirname, naam)], { cwd: root });
  const t = setTimeout(() => p.kill('SIGKILL'), 240000);
  p.stdout.on('data', d => uit += d); p.stderr.on('data', d => uit += d);
  p.on('close', code => { clearTimeout(t); const m = [...uit.matchAll(/(\d+) goed, (\d+) fout/g)].pop(); klaar({ goed: m ? +m[1] : 0, fout: m ? +m[2] : 0, ok: code === 0 && !!m && m[2] === '0', uit }); });
});
(async () => {
  fs.mkdirSync('/tmp/kh-test/t/dl', { recursive: true });
  await new Promise(r => server.listen(8099, '127.0.0.1', r));
  const kies = process.argv[2], tests = fs.readdirSync(__dirname).filter(f => /^v\d.*\.js$/.test(f) && (!kies || f.startsWith(kies)));
  let goed = 0; const mis = [], rij = tests.slice();
  const werker = async () => {
    for (let n; (n = rij.shift());) {
      let r = await draai(n);
      if (!r.ok) { console.log(n + ': mislukt, tweede poging'); r = await draai(n); }
      goed += r.goed; console.log(`${r.ok ? 'OK  ' : 'FOUT'} ${n}: ${r.goed} goed, ${r.fout} fout`);
      if (!r.ok) { mis.push(n); console.log(r.uit.split('\n').filter(x => !x.startsWith('OK')).join('\n').slice(0, 3000)); }
    }
  };
  await Promise.all([werker(), werker(), werker()]);
  fs.rmSync(path.join(www, 'upd-test.html'), { force: true });
  console.log(`${tests.length} browsertests, ${goed} controles goed, mislukt: ${mis.join(', ') || 'geen'}`);
  server.close(); process.exit(mis.length || !tests.length ? 1 : 0);
})();
