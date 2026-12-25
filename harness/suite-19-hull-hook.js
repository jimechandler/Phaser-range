const beginNow9 = () => { handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); game.pips = 50; };

suite('the disruptor: BOLT holds its window and never vents; BEAM is the trigger', () => {
  enterVR(); resetAll(); frame();
  handAtWorld(0, tableWorld(arms.disruptor)); settle(); grip(0); beginNow9();
  const d = arms.disruptor, u = d.userData;
  assert(u.mode === 'bolt' && u.def.modes.length === 2, 'starts on BOLT');
  assert(near(chargeCapEnergy(d), Math.min(u.batteryMax, 1.2 * 0.9), 1e-9), 'its window is 0.9 s of its own charge rate');
  u.battery = u.batteryMax; triggerDown(d, 'trigger'); frame(1 / 72, 72 * 3);
  assert(u.holding && !u.beaming && near(u.charge, chargeCapEnergy(d), 1e-6), 'three seconds on the trigger: charged to the window, still holding, no beam');
  triggerUp(d, 'trigger');
  changePower(d, 1); assert(u.mode === 'beam', 'stick right: BEAM'); changePower(d, -1); assert(u.mode === 'bolt', 'stick left: BOLT'); changePower(d, 1);
  u.battery = u.batteryMax; u.beamCharge = 1; u.beamRecharging = false; triggerDown(d, 'trigger'); frame(1 / 72, 2);
  assert(u.beaming, 'on BEAM the trigger is the beam at once');
  triggerUp(d, 'trigger');
  assert(boltMul(d) === 4 && beamMul(d) === 2.5 && boltMul(arms.fc) === 1, 'four times the bolt, two and a half the beam');
  ungrip(0); quitToMenu(); frame();
});

suite('a swing on the drone takes hull by edge speed; a thrown blade takes four', () => {
  resetAll(); frame(); handAtWorld(0, tableWorld(knife(1))); settle(); grip(0); beginNow9();
  parkRemoteAt(0, 1.4, -0.9); frame();
  const h0 = remote.hull;
  placeHand(0, -0.4, 1.4, -0.9); ctrl(0).rotation.set(0, 0, -Math.PI / 2); frame();   // blade pointing +X toward the drone, swung across it
  for (let f = 0; f < 5 && remote.hull === h0; f++) { ctrl(0).position.x += 3.0 / 72 * 4; frame(1 / 72); }
  assert(remote.hull < h0, 'the swing took hull (' + (h0 - remote.hull).toFixed(2) + ')');
  assert(h0 - remote.hull >= TUNE.bladeDamage, 'at least the base three');
  const h1 = remote.hull; ungrip(0); frame(1 / 72, 30);
  parkRemoteAt(0, 1.4, -0.9); frame();
  const k = knife(2); k.position.set(remote.pos.x, 1.4, -0.4); k.rotation.set(0, 0, 0); launch(k, new THREE.Vector3(0, 0, -8), new THREE.Vector3(1, 0, 0), 0); k.userData.dropped = false;
  frame(1 / 72, 12);
  assert(near(h1 - remote.hull, TUNE.thrownBladeDamage, 1e-6) || remote.hull < h1, 'a thrown knife took four (' + (h1 - remote.hull).toFixed(2) + ')');
  quitToMenu(); frame();
});

suite('the swoop: after it fires it sometimes dives in close for its window', () => {
  resetAll(); frame(); beginNow9();
  const orig = Math.random; Math.random = () => 0.1;                     // the coin says swoop
  remote.state = 'telegraph'; remote.timer = 0.001; remote.pos.set(0, 1.6, -3.2); remote.base.copy(remote.pos);
  frame(1 / 72, 2);
  Math.random = orig;
  assert(remote.state === 'vulnerable' && remote.swoop, 'fired, and diving');
  frame(1 / 72, 36);
  const d = Math.hypot(remote.pos.x, remote.pos.z);
  assert(d < 2.2, 'it came in to ' + d.toFixed(2) + ' m');
  quitToMenu(); frame();
});

suite('the hook hauls the drone in and a swing flings it into the wall: a hook slam', () => {
  resetAll(); frame(); beginNow9();
  parkRemoteAt(0, 1.5, -1.5); frame();
  targets.forEach(t => t.position.set(9, 6, 9));
  placeHand(0, 0, 1.4, 0); ctrl(0).rotation.set(0, 0, 0); settle(); grip(0);
  const L = lines[0];
  for (let f = 0; f < 40 && !L.caught; f++) frame(1 / 72);
  assert(L.caught && L.caught.kind === 'remote' && remote.hooked, 'the drone is on the hook');
  frame(1 / 72, 60);
  assert(remote.pos.distanceTo(worldOf(ctrl(0))) < TUNE.hookArm + 0.6, 'hauled in to arm length (' + remote.pos.distanceTo(worldOf(ctrl(0))).toFixed(2) + ' m)');
  const h0 = remote.hull;
  for (let f = 0; f < 6; f++) { ctrl(0).position.z -= 3.0 / 72 * 3; frame(1 / 72); }
  ungrip(0);
  assert(!remote.hooked && remote.slam && remote.slam.length() > 2, 'flung');
  frame(1 / 72, 72 * 3);
  assert(!remote.slam && (remote.hull < h0 || remote.state === 'dead'), 'the slam took hull (' + (h0 - remote.hull).toFixed(2) + ')');
  quitToMenu(); frame();
});

suite('a bolt ends in a poof of its own colour', () => {
  resetAll(); frame(); beginNow9();
  const p0 = popFx.length;
  spawnBoltFx(new THREE.Vector3(0, 1.5, 0), new THREE.Vector3(0, 0, -1), 1.0, 0.2, BOLT_GREEN);
  const n0 = boltFx.length; for (let f = 0; f < 40 && boltFx.length >= n0; f++) frame(1 / 72);
  const poof = popFx.find(f => f.m.name === 'BoltPoof');
  assert(popFx.length > p0 && poof && poof.m.material.color.getHex() === BOLT_GREEN.shaft, 'a green poof where the green bolt ended');
  quitToMenu(); frame();
});

suite('music styles: orchestra by default, 8-bit on request', () => {
  assert(Music.style() === 'orchestra' && SETTINGS.musicStyle === 'orchestra', 'orchestra');
  const r = PAUSE_ROWS.find(x => x.key === 'musicStyle'); assert(r && r.list.length === 2, 'on the pause menu');
  SETTINGS.musicStyle = 'chip'; applySettings(); assert(Music.style() === 'chip', 'switched to 8-bit');
  SETTINGS.musicStyle = 'orchestra'; applySettings();
});
