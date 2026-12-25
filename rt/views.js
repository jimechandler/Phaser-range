// scripted camera views + renderer stats per room, in real Chrome
const puppeteer = require('puppeteer-core');
const port = Number(process.argv[2] || 8765), shots = process.argv[3] || require('path').join(__dirname, 'views');
require('fs').mkdirSync(shots, { recursive: true });
(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1280,720'] });
  const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 720 });
  const errors = []; page.on('pageerror', e => errors.push('PAGEERROR ' + (e.message || e))); page.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|fonts/.test(m.text())) errors.push(m.text()); });
  await page.goto('http://localhost:' + port + '/', { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 1000));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const look = (yaw, pitch, x, y, z) => page.evaluate((yaw, pitch, x, y, z) => { desk.yaw = yaw; desk.pitch = pitch; if (x !== null) playerRig.position.set(x, y, z); }, yaw, pitch, x, y, z);
  const stats = async (label) => { const s = await page.evaluate(() => { const r = renderer.info.render; return { calls: r.calls, tris: r.triangles, geoms: renderer.info.memory.geometries, tex: renderer.info.memory.textures, fps: Math.round(fpsAvg) }; }); console.log(label.padEnd(26), JSON.stringify(s)); };
  await page.click('#btn-desk'); await wait(800);
  await look(0, -0.55, 0, 0, 0.2); await wait(400); await page.screenshot({ path: shots + '/lobby-table.png' }); await stats('lobby (table)');
  await look(Math.PI, -0.1, 0, 0, 0.2); await wait(400); await page.screenshot({ path: shots + '/lobby-wardrobe.png' });
  await look(-Math.PI / 2, -0.1, 0, 0, 0); await wait(400); await page.screenshot({ path: shots + '/lobby-comm.png' });
  await page.evaluate(() => { deskTake(ARMORY.find(d => d.id === 'tng')); beginDrill(); game.pips = 999; }); await wait(1500);
  // park the drone dead ahead and a target beside it, telegraphing
  await page.evaluate(() => { remote.pos.set(0, 1.6, -3); remote.base.copy(remote.pos); remote.from.copy(remote.pos); remote.to.copy(remote.pos); remote.t = 0; remote.travel = 99; remote.state = 'telegraph'; remote.timer = 0.4; remote.g.position.copy(remote.pos); targets.forEach((t, i) => { t.position.set(-1.2 + i * 2.4, 1.5, -3.5); t.userData.goal.copy(t.position); t.userData.goalT = 99; }); });
  await look(0, 0, 0, 0, 0); await wait(350); await page.screenshot({ path: shots + '/range-drone.png' }); await stats('range');
  await page.evaluate(() => { arms.tng.userData.power = 10; arms.tng.userData.battery = arms.tng.userData.batteryMax; fireBolt(arms.tng, 1.6); }); await wait(60); await page.screenshot({ path: shots + '/range-bolt.png' });
  await page.evaluate(() => { triggerDown(arms.tng, 'x'); }); await wait(1800); await page.screenshot({ path: shots + '/range-beam.png' }); await page.evaluate(() => triggerUp(arms.tng, 'x'));
  await page.evaluate(() => { deskTake(ARMORY.find(d => d.id === 'batleth')); }); await wait(300); await look(0, -0.3, 0, 0, 0); await wait(300); await page.screenshot({ path: shots + '/range-batleth.png' });
  await page.evaluate(() => { deskTake(ARMORY.find(d => d.id === 't1')); }); await wait(300); await page.screenshot({ path: shots + '/range-type1.png' });
  await page.evaluate(() => quitToMenu()); await wait(500);
  await page.evaluate(() => { setProgram('velocity'); deskTake(ARMORY.find(d => d.id === 'fc')); beginDrill(); game.pips = 999; }); await wait(2500);
  await page.evaluate(() => { const D = VEL.discs[0]; D.mesh.position.set(0.3, 1.5, -2.5); D.v.set(0, 0, 0.01); }); await look(0, 0, 0, 0, 0); await wait(200); await page.screenshot({ path: shots + '/velocity-disc.png' }); await stats('velocity');
  await page.evaluate(() => quitToMenu()); await wait(500);
  await page.evaluate(() => { SETTINGS.calisEnemies = 2; SETTINGS.calisWorld = 'arena'; setProgram('calisthenics'); deskTake(ARMORY.find(d => d.id === 'batleth')); beginDrill(); game.pips = 999; }); await wait(1200);
  await page.evaluate(() => { warriors.forEach((W, k) => { W.pos.set(-0.9 + k * 1.8, 0, -2.6); W.state = 'telegraph'; W.timer = 0.3; W.swing = k ? 'sweep' : 'overhead'; }); }); await wait(250);
  await look(0, -0.05, 0, 0, 0); await wait(100); await page.screenshot({ path: shots + '/calis-arena.png' }); await stats('calisthenics arena');
  await page.evaluate(() => { SETTINGS.calisWorld = 'qonos'; applyProgram(); warriors.forEach((W, k) => { W.pos.set(-0.9 + k * 1.8, 0, -2.6); W.state = 'approach'; }); }); await wait(600);
  await page.screenshot({ path: shots + '/calis-qonos.png' }); await stats('calisthenics qonos');
  await look(2.2, 0.25, 0, 0, 0); await wait(300); await page.screenshot({ path: shots + '/qonos-sky.png' });
  await page.evaluate(() => { const W = warriors[0]; W.state = 'recover'; W.timer = 5; W.chipCd = 0; W.pos.set(0.2, 0, -1.6); W.hp = 1; const head = warriorHeadPos(W, new THREE.Vector3()); warriorStruck(W, head, 'blade', true, arms.batleth); }); await look(0, 0, 0, 0, 0); await wait(400); await page.screenshot({ path: shots + '/qonos-kill.png' });
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})().catch(e => { console.error('FAILED', e); process.exit(1); });
