// one targeted view: lobby table from standing height, and the drone/phaser close up
const puppeteer = require('puppeteer-core');
(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1280,720'] });
  const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 720 });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|fonts/.test(m.text())) errors.push(m.text()); });
  await page.goto('http://localhost:8765/', { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 900));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await page.click('#btn-desk'); await wait(600);
  await page.evaluate(() => { desk.yaw = 0; desk.pitch = -0.6; playerRig.position.set(0, 0, 0.15); }); await wait(400);
  await page.screenshot({ path: require('path').join(__dirname, 'views', 'a-table.png') });
  await page.evaluate(() => { desk.yaw = 0; desk.pitch = -0.2; playerRig.position.set(0, 0, 0.9); }); await wait(300);
  await page.screenshot({ path: require('path').join(__dirname, 'views', 'a-table-back.png') });
  await page.evaluate(() => { deskTake(ARMORY.find(d => d.id === 'tng')); beginDrill(); game.pips = 999; }); await wait(1200);
  await page.evaluate(() => { remote.pos.set(0.4, 1.5, -1.6); remote.base.copy(remote.pos); remote.from.copy(remote.pos); remote.to.copy(remote.pos); remote.t = 0; remote.travel = 99; remote.state = 'stalk'; remote.timer = 99; remote.g.position.copy(remote.pos); desk.yaw = 0; desk.pitch = 0; playerRig.position.set(0, 0, 0); });
  await wait(300); await page.screenshot({ path: require('path').join(__dirname, 'views', 'a-drone.png') });
  await page.evaluate(() => { arms.tng.userData.power = 5; arms.tng.userData.battery = arms.tng.userData.batteryMax; arms.tng.userData.beamCharge = 1; triggerDown(arms.tng, 'x'); }); await wait(1400);
  await page.screenshot({ path: require('path').join(__dirname, 'views', 'a-beam.png') }); await page.evaluate(() => triggerUp(arms.tng, 'x'));
  await page.evaluate(() => { deskTake(ARMORY.find(d => d.id === 't1')); desk.pitch = -0.35; }); await wait(300); await page.screenshot({ path: require('path').join(__dirname, 'views', 'a-type1.png') });
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})();
