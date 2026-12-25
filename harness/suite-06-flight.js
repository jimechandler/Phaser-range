/* put a weapon in flight directly, with a chosen pose and velocity */
const fling = (w, pos, quat, vel, spin = 0) => {
  w.position.copy(pos); w.quaternion.copy(quat);
  launch(w, vel, new THREE.Vector3(1, 0, 0), spin); w.userData.dropped = false;
};
const pointing = (dir) => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3(...dir).normalize());
const impacts = []; const _impact = AudioKit.impact, _stick = AudioKit.stick;
AudioKit.impact = (s, heavy) => { impacts.push({ s, heavy }); };
let sticks = 0; AudioKit.stick = () => { sticks++; };

suite('a knife thrown point-first at speed plants in the floor, buried to stickEmbed', () => {
  enterVR(); resetAll(); frame(); game.phase = 'playing'; game.running = true; stageTable.visible = false;
  const k = knife(1); sticks = 0;
  fling(k, new THREE.Vector3(1.5, 1.0, -1.5), pointing([0, -1, 0]), new THREE.Vector3(0, -5, 0));
  frame(1 / 72, 90);
  assert(k.userData.holder === 'stuck', 'planted');
  assert(near(k.position.y, 0.255 - TUNE.stickEmbed, 1e-6), 'tip is ' + TUNE.stickEmbed + ' m into the floor (origin at ' + k.position.y.toFixed(3) + ')');
  const tip = new THREE.Vector3(0, 0, -0.255).applyQuaternion(k.quaternion).add(k.position);
  assert(near(tip.y, -TUNE.stickEmbed, 1e-6), 'tip depth');
  assert(sticks === 1, 'one planting sound');
  assert(!near(k.rotation.x, 0, 1e-3) || !near(k.rotation.z, 0, 1e-3), 'it stays at the angle it struck, not laid flat');
});

suite('the same knife landing flat bounces, skids and lies where it stops', () => {
  const k = knife(2); impacts.length = 0;
  fling(k, new THREE.Vector3(-1.5, 1.2, -1.5), pointing([1, 0, 0]), new THREE.Vector3(0.5, -4, 0));
  let rose = false, minY = 9, lastY = 9;
  for (let f = 0; f < 240; f++) { frame(1 / 72); if (k.userData.holder !== 'flight') break;
    if (k.position.y > lastY + 1e-4 && lastY < 0.3) rose = true; lastY = k.position.y; minY = Math.min(minY, k.position.y); }
  assert(rose, 'it came back up off the floor at least once');
  assert(k.userData.bounces >= 1, 'bounces counted (' + k.userData.bounces + ')');
  assert(k.userData.holder === 'stuck', 'came to rest');
  assert(near(k.position.y, 0.06, 1e-6) && near(k.rotation.x, 0, 1e-6) && near(k.rotation.z, 0, 1e-6), 'lying flat on the floor');
  assert(impacts.length >= 1 && !impacts[0].heavy, 'a bright steel impact was heard');
});

suite('a dropped phaser never plants; it bounces and ends on its side', () => {
  const fc = arms.fc; impacts.length = 0; sticks = 0;
  fling(fc, new THREE.Vector3(1.0, 1.4, 1.0), pointing([0, -1, 0]), new THREE.Vector3(0, -6, 0)); fc.userData.dropped = true;
  frame(1 / 72, 240);
  assert(fc.userData.holder === 'stuck' && sticks === 0, 'no planting for a gun');
  assert(near(fc.rotation.z, Math.PI / 2, 1e-6) && near(fc.position.y, 0.06, 1e-6), 'on its side on the floor');
  assert(fc.userData.bounces >= 1, 'it bounced first');
});

suite('mass: the bat\'leth leaves the hand slower and spins slower than a knife', () => {
  assert(throwFactor(2.4) < throwFactor(0.5), 'heavier → smaller factor (' + throwFactor(2.4).toFixed(2) + ' vs ' + throwFactor(0.5).toFixed(2) + ')');
  resetAll(); frame();
  const v = new THREE.Vector3(0, 1, -3);
  handAtWorld(0, tableWorld(knife(3))); settle(); grip(0);
  throwWeapon(knife(3), 0, v); const vk = knife(3).userData.vel.length(), sk = knife(3).userData.spinRate;
  handAtWorld(1, tableWorld(arms.batleth)); settle(); grip(1);
  throwWeapon(arms.batleth, 1, v); const vb = arms.batleth.userData.vel.length(), sb = arms.batleth.userData.spinRate;
  assert(vb < vk * 0.7, 'bat\'leth flies at ' + (vb / vk * 100).toFixed(0) + '% of the knife\'s speed');
  assert(sb < sk, 'and tumbles slower');
  frame(1 / 72, 400);
  // dropped flat from chest height it cannot plant — it thuds
  game.phase = 'playing'; game.running = true; stageTable.visible = false; impacts.length = 0;
  fling(arms.batleth, new THREE.Vector3(1.5, 1.3, 1.5), pointing([1, 0, 0]), new THREE.Vector3(0, -2, 0));
  frame(1 / 72, 300);
  assert(impacts.some(i => i.heavy), 'the bat\'leth lands with a thud');
  assert(arms.batleth.userData.holder === 'stuck' && near(arms.batleth.rotation.x, 0, 1e-6), 'and lies flat');
});

suite('Velocity court: point-first into the wall plants, flat into the wall bounces back', () => {
  resetAll(); frame(); setProgram('velocity'); game.phase = 'playing'; game.running = true; stageTable.visible = false;
  const X = TUNE.courtX - 0.03;
  const k1 = knife(4);
  fling(k1, new THREE.Vector3(X - 1.0, 1.5, 0), pointing([1, 0, 0]), new THREE.Vector3(6, 0.5, 0));
  frame(1 / 72, 60);
  assert(k1.userData.holder === 'stuck', 'in the wall');
  const tip = new THREE.Vector3(0, 0, -0.255).applyQuaternion(k1.quaternion).add(k1.position);
  assert(near(tip.x, X + TUNE.stickEmbed, 1e-4), 'tip buried ' + TUNE.stickEmbed + ' m past the wall (' + (tip.x - X).toFixed(3) + ')');
  const k2 = knife(5);
  fling(k2, new THREE.Vector3(X - 1.0, 1.5, 0), pointing([0, 0, -1]), new THREE.Vector3(6, 0.5, 0));
  let hitWall = false;
  for (let f = 0; f < 60; f++) { frame(1 / 72); if (k2.userData.vel.x < 0) { hitWall = true; break; } }
  assert(hitWall && k2.userData.holder === 'flight', 'it came off the wall still flying');
  assert(k2.position.x <= X + 1e-6, 'and is inside the court');
  frame(1 / 72, 400);
  assert(k2.userData.holder === 'stuck' && near(k2.position.y, 0.06, 1e-6), 'then rests on the floor');
  setProgram('range');
});

suite('the range has an outer wall: a blade cast into the dark plants in it, a gun comes back', () => {
  resetAll(); frame(); game.phase = 'playing'; game.running = true; stageTable.visible = false;
  const R = TUNE.arenaRMax + 1.2;
  const k = knife(6);
  fling(k, new THREE.Vector3(0, 1.5, -3), pointing([0, 0, -1]), new THREE.Vector3(0, 1.0, -9));
  frame(1 / 72, 120);
  assert(k.userData.holder === 'stuck', 'planted');
  assert(Math.hypot(k.position.x, k.position.z) > R - 0.5 && Math.hypot(k.position.x, k.position.z) < R + 0.3, 'at the holodeck wall');
  const g = arms.tng;
  fling(g, new THREE.Vector3(0, 1.5, -3), pointing([0, 0, -1]), new THREE.Vector3(0, 1.0, -9)); g.userData.dropped = true;
  let turned = false;
  for (let f = 0; f < 200; f++) { frame(1 / 72); if (g.userData.vel.z > 0) { turned = true; break; } }
  assert(turned, 'the phaser bounced off the wall');
  frame(1 / 72, 500);
  assert(g.userData.holder === 'stuck' && Math.hypot(g.position.x, g.position.z) < R, 'and rests inside the range');
});
AudioKit.impact = _impact; AudioKit.stick = _stick;
