const puppeteer = require('puppeteer-core');
(async () => {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1280,720'] });
  const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 720 });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|fonts/.test(m.text())) errors.push(m.text()); });
  await page.goto('http://localhost:8765/', { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 900));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await page.click('#btn-desk'); await wait(600);
  await page.evaluate(() => {
    playerRig.position.set(0, 0, 0); desk.yaw = 0; desk.pitch = 0; camera.updateMatrixWorld(true);
    playerFrame.eye = 1.6; bodyFrame.getWorldQuaternion(playerFrame.q);
    toast('REMOTE HIT +25'); drawWrist();
    poseBody(avatar.rig, playerFrame); avatar.rig.g.visible = true; bodyTick = function () {};
    avatar.dummy.g.visible = false; wardrobe.g.visible = false;
  });
  const shots = [['f-wrist', [0.66, -0.78, 0.10], Math.PI / 2, 0.08], ['f-wrist-2', [0.55, -0.72, 0.40], Math.PI / 2 - 0.55, 0.0]];
  for (const [n, p, yaw, pitch] of shots) {
    await page.evaluate((p, yaw, pitch) => { playerRig.position.set(p[0], p[1], p[2]); desk.yaw = yaw; desk.pitch = pitch; }, p, yaw, pitch);
    await wait(350); await page.screenshot({ path: require('path').join(__dirname, 'views', '') + n + '.png' });
  }
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})();
