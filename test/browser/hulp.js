// Playwright voor de browsertests, met een vaste datum en tijdzone, zodat de uitkomst niet van de dag of het uur afhangt.
// Chrome: standaard /usr/bin/google-chrome, anders het pad in de omgevingsvariabele CHROME.
process.env.TZ = 'Europe/Amsterdam';
const { chromium } = require('playwright-core');
const verschil = new Date('2026-12-26T12:00:00').getTime() - Date.now();
const zetKlok = v => {
  const Echt = Date;
  class Vast extends Echt { constructor(...a) { if (a.length) super(...a); else super(Echt.now() + v); } static now() { return Echt.now() + v; } }
  globalThis.Date = Vast;
};
zetKlok(verschil);
exports.chromium = {
  async launch(opties = {}) {
    const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', ...opties });
    const nieuw = b.newContext.bind(b);
    b.newContext = async (o = {}) => { const c = await nieuw({ timezoneId: 'Europe/Amsterdam', locale: 'nl-NL', ...o }); await c.addInitScript(zetKlok, verschil); return c; };
    return b;
  }
};
