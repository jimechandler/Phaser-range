// v0.28 views: the PADD on the table and in the hand, its pages, and the wrist display on the bracer
const puppeteer = require('puppeteer-core');
(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1280,720'] });
  const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 720 });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|fonts/.test(m.text())) errors.push(m.text()); });
  await page.goto('http://localhost:8765/', { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 900));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await page.click('#btn-desk'); await wait(600);
  // the PADD at the front-right corner of the table
  await page.evaluate(() => { desk.yaw = -0.5; desk.pitch = -0.75; playerRig.position.set(0.6, 0, 0.25); }); await wait(400);
  await page.screenshot({ path: require('path').join(__dirname, 'views', 'b-padd-table.png') });
  // in the hand: the desk hand rides the aim ray, the screen toward the camera
  await page.evaluate(() => { deskKeyDown({ code: 'Digit0', preventDefault() {} }); desk.yaw = 0; desk.pitch = -0.1; playerRig.position.set(0, 0, 0.6); }); await wait(500);
  await page.screenshot({ path: require('path').join(__dirname, 'views', 'b-padd-hand.png') });
  await page.evaluate(() => { deskKeyDown({ code: 'BracketRight', preventDefault() {} }); deskKeyDown({ code: 'BracketRight', preventDefault() {} }); deskKeyDown({ code: 'BracketRight', preventDefault() {} }); }); await wait(300);
  await page.screenshot({ path: require('path').join(__dirname, 'views', 'b-padd-page4.png') });
  // the PADD canvas itself, straight from the 2D context
  const paddPng = await page.evaluate(() => { paddScreen.page = 0; drawPadd(); return paddScreen.cv.toDataURL('image/png'); });
  require('fs').writeFileSync(require('path').join(__dirname, 'views', 'b-padd-canvas.png'), Buffer.from(paddPng.split(',')[1], 'base64'));
  // the wrist display canvas, with a toast and in a running program
  const wristPng = await page.evaluate(() => { toast('REMOTE HIT +25'); drawWrist(); return wristDisplay.cv.toDataURL('image/png'); });
  require('fs').writeFileSync(require('path').join(__dirname, 'views', 'b-wrist-toast.png'), Buffer.from(wristPng.split(',')[1], 'base64'));
  const wristPng2 = await page.evaluate(() => { lastToastAt = -99; beginDrill(); game.score = 1250; game.pips = 2; drawWrist(); return wristDisplay.cv.toDataURL('image/png'); });
  require('fs').writeFileSync(require('path').join(__dirname, 'views', 'b-wrist-score.png'), Buffer.from(wristPng2.split(',')[1], 'base64'));
  // the bracer on the body: show the local rig, posed by the desk hand, and look at the right forearm
  await page.evaluate(() => { quitToMenu(); avatar.rig.g.visible = true; desk.yaw = 0; desk.pitch = -0.5; playerRig.position.set(0, 0, 0); });
  await wait(400);
  const info = await page.evaluate(() => { const br = avatar.rig.bracers.right; const p = br.face.getWorldPosition(new THREE.Vector3()); return { face: p.toArray().map(v => +v.toFixed(2)), visible: br.g.visible && avatar.rig.g.visible }; });
  console.log('bracer', JSON.stringify(info));
  // frame the right bracer from the front with a free camera: temporarily aim the desk view at it
  await page.evaluate(() => { const br = avatar.rig.bracers.right; const p = br.face.getWorldPosition(new THREE.Vector3()); playerRig.position.set(p.x - 0.25, 0, p.z + 0.55); desk.yaw = 0.35; desk.pitch = -0.55; }); await wait(400);
  await page.screenshot({ path: require('path').join(__dirname, 'views', 'b-bracer.png') });
  // the arch HUD with the toast line, in the range
  await page.evaluate(() => { avatar.rig.g.visible = false; playerRig.position.set(0, 0, 0); desk.yaw = 0; desk.pitch = 0.1; deskTake(ARMORY.find(d => d.id === 'tng')); beginDrill(); game.pips = 999; toast('REMOTE HIT +25'); hudDirty = true; }); await wait(900);
  await page.screenshot({ path: require('path').join(__dirname, 'views', 'b-hud-toast.png') });
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})();
