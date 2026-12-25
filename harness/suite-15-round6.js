const beginNow6 = () => { handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); game.pips = 50; };

suite('the Type 1: the Onshape prop decodes, rolls its barrel at kill, and shoots blue then red', () => {
  enterVR(); resetAll(); frame();
  const t = arms.t1; assert(t, 'on the table');
  const parts = ['guard', 'rear', 'handle', 'rotary', 'red'].map(id => { let m = null; t.traverse(o => { if (o.name === 'Type1_' + id) m = o; }); return m; });
  assert(parts.every(Boolean), 'all five shells present');
  const tri = parts.reduce((n, m) => n + m.geometry.index.array.length / 3, 0);
  assert(tri > 7000 && tri < 9000, 'about eight thousand triangles (' + tri + ')');
  const pos = parts[2].geometry.attributes.position.array;
  let minZ = 9, maxZ = -9, minY = 9; for (let i = 0; i < pos.length; i += 3) { minZ = Math.min(minZ, pos[i + 2]); maxZ = Math.max(maxZ, pos[i + 2]); minY = Math.min(minY, pos[i + 1]); }
  assert(minY < -0.10 && maxZ > 0.10, 'the grip hangs below the origin and the handle runs back');
  assert(t.userData.muzzle.position.z < -0.09 && t.userData.muzzle.position.z > -0.12, 'muzzle at the front of the barrel');
  assert(parts[3].parent === t.userData.rotary && parts[4].parent === t.userData.rotary, 'barrel and red light rotate together');
  t.userData.power = 5; updatePowerVisual(t);
  assert(near(t.userData.rotary.rotation.z, 0) && boltColorsFor(t) === BOLT_BLUE, 'stun: barrel home, blue bolts');
  t.userData.power = 9; updatePowerVisual(t);
  assert(near(t.userData.rotary.rotation.z, Math.PI) && boltColorsFor(t) === BOLT_RED && t.userData.killLampMat.color.getHex() === 0xff5a2a, 'kill: barrel rolled, red light, red bolts');
  t.userData.power = 5; updatePowerVisual(t);
  assert(arms.t1.userData.tableAnchor.position.x < arms.disruptor.userData.tableAnchor.position.x, 'on the table between the 32nd-century and the disruptor');
});

suite('the bolt is a foot long whatever the charge, and its diameter is the charge', () => {
  const g0 = boltFx.length;
  spawnBoltFx(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), 5, 0.05);
  spawnBoltFx(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), 5, 1.0);
  const a = boltFx[g0].g.children[0].scale, b = boltFx[g0 + 1].g.children[0].scale;
  assert(near(a.y, 0.305, 1e-6) && near(b.y, 0.305, 1e-6), 'both twelve inches (' + a.y + ')');
  assert(b.x / a.x > 3.5, 'a full cell is ' + (b.x / a.x).toFixed(1) + '× the diameter of a snap shot');
  assert(boltFx[g0].g.children[0].geometry === boltFx[g0 + 1].g.children[0].geometry, 'on one shared geometry');
  boltFx.splice(g0, 2).forEach(f => retireBolt(f));
});

suite('the remote\'s hull: ten cells, taken by tags, chips, blades and slams; the next one comes quicker', () => {
  resetAll(); frame(); beginNow6();
  assert(remote.hull === TUNE.remoteHull && remote.hullMax === 10 && remote.g.visible, 'a fresh drone with ten cells');
  remote.state = 'vulnerable'; remote.timer = 5; onRemoteTagged();
  assert(remote.hull === 8 && remote.state === 'stalk', 'a tag in the window takes two cells and knocks it off its pattern (' + remote.hull + ')');
  onRemoteChippedBy(1.5, 'phaser');
  assert(near(remote.hull, 6.5), 'a chip takes what it is worth (' + remote.hull + ')');
  const drones0 = game.drones, score0 = game.score;
  remote.state = 'vulnerable'; remote.timer = 5; onRemoteTagged(6.5, 'blade');
  assert(remote.state === 'dead' && !remote.g.visible && game.drones === drones0 + 1, 'the hull gone, the drone is destroyed');
  assert(game.score - score0 >= TUNE.ptsRemoteKill && TUNE.ptsRemoteKill === 300, 'paid 300 for it');
  onRemoteTagged(); onRemoteChippedBy(2, 'x');
  assert(game.drones === drones0 + 1 && remote.state === 'dead', 'a dead drone cannot be hit again');
  frame(1 / 72, Math.ceil(TUNE.remoteRespawn * 72) + 5);
  assert(remote.state === 'stalk' && remote.g.visible && remote.hull === 10, 'the next one is in with a full hull');
  assert(near(remoteAgilityNow(), TUNE.remoteAgility * 1.08, 1e-9), 'and it is eight percent quicker');
  // a disruptor kill disintegrates it
  remote.state = 'vulnerable'; remote.timer = 5; const d0 = dissolves.length; onRemoteTagged(99, 'disruptor');
  assert(remote.state === 'dead' && dissolves.length > d0, 'under a disruptor it comes apart');
  quitToMenu(); frame();
});

suite('the range clock: four minutes, a warning at thirty seconds, then time', () => {
  resetAll(); frame(); beginNow6();
  assert(near(clockLeft(), TUNE.rangeTime, 0.1), 'starts full');
  game.startTime = gt - (TUNE.rangeTime - 29);
  frame(1 / 72, 3);
  assert(game.warned30 && game.running, 'thirty-second warning, still running');
  game.startTime = gt - (TUNE.rangeTime + 0.1); frame();
  assert(game.over && !game.running, 'time is up: the program ends');
  quitToMenu(); frame();
});

suite('Velocity: five strikes burst the disc and the court serves another', () => {
  resetAll(); frame(); setProgram('velocity'); frame(); beginNow6();
  frame(1 / 72, 72 * 2);
  const D = VEL.discs[0]; assert(D && D.live, 'a disc in play');
  const drones0 = game.drones || 0;
  for (let k = 0; k < TUNE.discHP - 1; k++) { registerDiscStrike(D); }
  assert(!D.dead && VEL.discs[0] === D, 'four strikes: still flying');
  registerDiscStrike(D);
  assert(D.dead && VEL.discs.indexOf(D) < 0 && VEL.discs.length === 1 && VEL.discs[0] !== D, 'the fifth bursts it and a fresh disc is waiting to serve');
  assert(game.drones === drones0 + 1, 'counted');
  frame(1 / 72, 72 * 2);
  assert(VEL.discs[0].live, 'served');
  quitToMenu(); frame(); setProgram('range');
});

suite('arms reach the fists; the line leaves from the bracer port', () => {
  resetAll(); frame();
  const rig = avatar.rig;
  camera.position.set(0, 1.6, 0); placeHand(0, -0.25, 1.35, -0.45); placeHand(1, 0.25, 1.35, -0.45); frame(1 / 72, 3);
  const upper = rig.g.children.find(c => c.name === 'UpperArmL'), fore = rig.g.children.find(c => c.name === 'ForearmL');
  assert(near(upper.scale.y, 0.31 * rig.s, 1e-6) && near(fore.scale.y, 0.30 * rig.s, 1e-6), 'upper 31 cm, forearm 30 cm');
  const fistL = rig.g.children.find(c => c.name === 'FistL');
  const iL = handForSide('left');
  assert(fistL.position.distanceTo(fistCenter(iL)) < 1e-6, 'the fist is at the fist centre');
  // elbow: for a hand out front the elbow is below the shoulder–hand line; raise the hand and it swings out and back
  const elbowZ0 = fore.position.z;
  ctrl(iL).position.y = 1.95; frame(1 / 72, 2);
  const elbowZ1 = fore.position.z;
  assert(elbowZ1 > elbowZ0 - 0.05, 'raised hand: the elbow comes back rather than diving forward');
  placeHand(0, -0.25, 1.35, -0.45); frame();
  ARMS.forEach(w => { if (isLost(w)) returnToTable(w); });
  ctrl(0).rotation.set(0.6, Math.PI, 0); settle(); grip(0);
  const L = lines[0]; assert(L.state === 'cast', 'line cast');
  const port = new THREE.Vector3(); bracerPort(0, port);
  assert(L.pts[0].distanceTo(port) < 1e-6, 'anchored at the wrist port');
  assert(port.distanceTo(worldOf(ctrl(0))) > 0.05, 'which is not the controller origin');
  ungrip(0); frame(1 / 72, 60);
});
