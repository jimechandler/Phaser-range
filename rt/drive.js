// drives the desktop drill in a real headless Chrome with software WebGL and reports every console error
const puppeteer = require('puppeteer-core');
const port = Number(process.argv[2] || 8765), shots = process.argv[3] || require('path').join(__dirname, 'shots');
require('fs').mkdirSync(shots, { recursive: true });
(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true,
    args: ['--no-sandbox', '--disable-gpu-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1280,720', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 720 });
  const errors = [], logs = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + (e.stack || e.message || e)));
  page.on('console', m => { const t = m.type(), txt = m.text(); if (t === 'error' || t === 'warning') errors.push(t.toUpperCase() + ' ' + txt); else logs.push(txt); });
  page.on('requestfailed', r => { if (!/three\.min\.js|localhost/.test(r.url())) logs.push('REQFAIL ' + r.url()); else errors.push('REQFAIL ' + r.url()); });
  const step = async (label, fn) => { try { await fn(); } catch (e) { errors.push('STEP ' + label + ': ' + (e.message || e)); } };
  await page.goto('http://localhost:' + port + '/', { waitUntil: 'load', timeout: 60000 });
  await new Promise(r => setTimeout(r, 1500));
  const hasThree = await page.evaluate(() => !!window.THREE && THREE.REVISION);
  logs.push('THREE revision: ' + hasThree);
  await page.screenshot({ path: shots + '/01-lobby.png' });
  const state = async () => page.evaluate(() => ({ phase: game.phase, running: game.running, over: game.over, program: game.program, mode: game.mode, score: game.score, wave: game.wave, pips: game.pips, fps: Math.round(fpsAvg || 0), held: heldBy(2) ? heldBy(2).userData.id : null, targets: targets.length, bolts: boltFx.length }));
  // ── the desktop drill ──
  await step('desk', async () => { await page.click('#btn-desk'); });
  await new Promise(r => setTimeout(r, 1200));
  logs.push('after desk: ' + JSON.stringify(await state()));
  await page.screenshot({ path: shots + '/02-desk-lobby.png' });
  await step('take fc', async () => { await page.keyboard.press('Digit1'); });
  await step('begin', async () => { await page.keyboard.press('Enter'); });
  await new Promise(r => setTimeout(r, 1500));
  logs.push('after begin: ' + JSON.stringify(await state()));
  await step('fire', async () => { for (let k = 0; k < 6; k++) { await page.mouse.move(640 + k * 20, 360); await page.mouse.down(); await new Promise(r => setTimeout(r, 120)); await page.mouse.up(); await new Promise(r => setTimeout(r, 250)); } });
  await step('beam', async () => { await page.mouse.down(); await new Promise(r => setTimeout(r, 2500)); await page.mouse.up(); });
  await step('power', async () => { for (let k = 0; k < 5; k++) await page.mouse.wheel({ deltaY: -100 }); await new Promise(r => setTimeout(r, 300)); });
  await step('move', async () => { await page.keyboard.down('KeyW'); await new Promise(r => setTimeout(r, 600)); await page.keyboard.up('KeyW'); await page.keyboard.press('Space'); await page.keyboard.press('KeyC'); await page.keyboard.press('KeyC'); });
  for (const key of ['Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9']) {
    await step(key, async () => { await page.keyboard.press(key); await new Promise(r => setTimeout(r, 200)); await page.mouse.down(); await new Promise(r => setTimeout(r, 400)); await page.mouse.up(); await new Promise(r => setTimeout(r, 300)); });
  }
  await step('throw knife', async () => { await page.keyboard.press('Digit9'); await new Promise(r => setTimeout(r, 200)); await page.keyboard.press('KeyG'); await new Promise(r => setTimeout(r, 1500)); await page.keyboard.press('KeyF'); });
  await step('drop', async () => { await page.keyboard.press('KeyX'); await new Promise(r => setTimeout(r, 800)); await page.keyboard.press('KeyF'); });
  await step('line', async () => { await page.keyboard.press('KeyB'); await page.keyboard.press('KeyX'); await new Promise(r => setTimeout(r, 300)); await page.keyboard.press('KeyT'); await new Promise(r => setTimeout(r, 1500)); await page.keyboard.press('KeyT'); await new Promise(r => setTimeout(r, 800)); });
  await new Promise(r => setTimeout(r, 4000));
  logs.push('range running: ' + JSON.stringify(await state()));
  await page.screenshot({ path: shots + '/03-range.png' });
  await step('pause', async () => { await page.keyboard.press('KeyP'); await new Promise(r => setTimeout(r, 500)); });
  await page.screenshot({ path: shots + '/04-pause.png' });
  await step('resume', async () => { await page.keyboard.press('KeyP'); await new Promise(r => setTimeout(r, 500)); });
  await step('to lobby', async () => { await page.evaluate(() => quitToMenu()); await new Promise(r => setTimeout(r, 800)); });
  // ── velocity ──
  await step('velocity', async () => { await page.evaluate(() => setProgram('velocity')); await page.keyboard.press('Digit1'); await page.keyboard.press('Enter'); });
  await new Promise(r => setTimeout(r, 2000));
  await step('vel fire', async () => { for (let k = 0; k < 8; k++) { await page.mouse.down(); await new Promise(r => setTimeout(r, 150)); await page.mouse.up(); await new Promise(r => setTimeout(r, 400)); } });
  await new Promise(r => setTimeout(r, 5000));
  logs.push('velocity: ' + JSON.stringify(await state()));
  await page.screenshot({ path: shots + '/05-velocity.png' });
  await step('to lobby 2', async () => { await page.evaluate(() => quitToMenu()); await new Promise(r => setTimeout(r, 800)); });
  // ── calisthenics, both worlds ──
  await step('calis', async () => { await page.evaluate(() => { SETTINGS.calisEnemies = 3; setProgram('calisthenics'); }); await page.keyboard.press('Digit7'); await page.keyboard.press('Enter'); });
  await new Promise(r => setTimeout(r, 8000));
  logs.push('calisthenics arena: ' + JSON.stringify(await state()) + ' warriors ' + await page.evaluate(() => warriors.map(W => W.kind + ':' + W.state).join(',')));
  await page.screenshot({ path: shots + '/06-calis-arena.png' });
  await step('qonos', async () => { await page.evaluate(() => { SETTINGS.calisWorld = 'qonos'; applyProgram(); }); await new Promise(r => setTimeout(r, 2500)); });
  await page.screenshot({ path: shots + '/07-calis-qonos.png' });
  await step('swing', async () => { await page.keyboard.press('Digit9'); for (let k = 0; k < 10; k++) { await page.mouse.move(400 + k * 40, 300 + (k % 2) * 60); await new Promise(r => setTimeout(r, 40)); } await page.keyboard.press('KeyG'); });
  await new Promise(r => setTimeout(r, 3000));
  await step('end', async () => { await page.evaluate(() => { game.pips = 1; onPlayerHit(); }); await new Promise(r => setTimeout(r, 2500)); });
  logs.push('after end: ' + JSON.stringify(await state()));
  await page.screenshot({ path: shots + '/08-end.png' });
  await step('resume saved', async () => { await page.evaluate(() => { quitToMenu(); }); await new Promise(r => setTimeout(r, 500)); await page.evaluate(() => { setProgram('range'); }); await page.keyboard.press('Enter'); await new Promise(r => setTimeout(r, 1500)); await page.evaluate(() => { saveGame(); quitToMenu(); }); await new Promise(r => setTimeout(r, 500)); await page.evaluate(() => resumeGame()); await new Promise(r => setTimeout(r, 1200)); });
  logs.push('after resume: ' + JSON.stringify(await state()));
  await step('leave', async () => { await page.evaluate(() => leaveHolodeck()); await new Promise(r => setTimeout(r, 500)); });
  await page.screenshot({ path: shots + '/09-back.png' });
  const uniq = [...new Set(errors)];
  console.log('LOGS'); logs.forEach(l => console.log('  ' + l));
  console.log('ERRORS (' + uniq.length + ' distinct, ' + errors.length + ' total)'); uniq.slice(0, 40).forEach(e => console.log('  ' + e.slice(0, 400)));
  await browser.close();
})().catch(e => { console.error('DRIVER FAILED', e); process.exit(1); });
