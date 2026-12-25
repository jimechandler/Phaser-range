const beginNow8 = () => { handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); game.pips = 50; };
const openUp = (W) => { W.state = 'recover'; W.timer = 5; W.chipCd = 0; W.pos.set(0, 0, -1.6); frame(); };

suite('the lobby: an LCARS console at the table picks the program, by touch or by pointing', () => {
  enterVR(); resetAll(); frame();
  assert(tableConsole.buttons.length === 5 && lobbyPads.length === 5, 'five buttons');
  assert(lobbyPads.every(p => p.mesh.parent === tableConsole.mesh), 'each has a touch anchor on the panel');
  const top = worldOf(lobbyPads[0].mesh);
  assert(top.y > 0.55 && top.y < 0.95 && top.z > -0.5 && top.z < -0.1, 'hung on the table\'s front face below the lip, in reach (' + top.y.toFixed(2) + ', ' + top.z.toFixed(2) + ')');
  handAtWorld(0, worldOf(lobbyPads.find(p => p.id === 'velocity').mesh)); settle(); handFire(hands[0], true, 'trigger');
  assert(game.program === 'velocity', 'touched VELOCITY');
  // point at CALISTHENICS from a metre back
  placeHand(0, 0.3, 1.3, 0.4); ctrl(0).lookAt(worldOf(lobbyPads.find(p => p.id === 'calisthenics').mesh)); ctrl(0).rotateY(Math.PI); frame();
  assert(lobbyPointers[0].line.visible, 'the pointer shows on the console');
  handFire(hands[0], true, 'trigger');
  assert(game.program === 'calisthenics', 'pointed at CALISTHENICS');
  setProgram('range');
});

suite('the wardrobe is behind you now; the mannequin faces the table', () => {
  assert(wardrobe.g.position.z > 1.5 && avatar.dummyAt.z > 1.5, 'both at +Z, behind a player facing the table');
  const head = avatar.dummy.g.children.find(c => c.name === 'Head'), torso = avatar.dummy.g.children.find(c => c.name === 'Torso');
  assert(head.position.z < torso.position.z, 'the mannequin\'s head sits toward the table, in front of its chest');
  placeHand(0, 0, 1.3, 0.3); ctrl(0).lookAt(wardrobe.panel.getWorldPosition(new THREE.Vector3())); ctrl(0).rotateY(Math.PI); frame();
  const hit = wardrobeHit(worldOf(ctrl(0)), new THREE.Vector3(0, 0, -1).applyQuaternion(ctrl(0).getWorldQuaternion(new THREE.Quaternion())));
  assert(hit, 'a hand turned round can point at it');
});

suite('the line is a shot: two metres out in a tenth of a second, taut behind the hook', () => {
  resetAll(); frame(); ARMS.forEach(w => { if (isLost(w)) returnToTable(w); });
  placeHand(0, 0, 1.4, 0); ctrl(0).rotation.set(0.1, 0, 0); settle(); grip(0);
  const L = lines[0]; assert(L.state === 'cast', 'cast');
  frame(1 / 72, 7);
  const d = L.pts[LINE_SEGS].distanceTo(L.pts[0]);
  assert(d > 2.0, 'the hook is ' + d.toFixed(2) + ' m out after 0.1 s');
  const mid = L.pts[5]; const onLine = mid.clone().sub(L.pts[0]).cross(L.pts[LINE_SEGS].clone().sub(L.pts[0])).length() / d;
  assert(onLine < 0.02, 'the rope runs straight to it');
  frame(1 / 72, 30);
  assert(L.state === 'whip' && near(L.pts[LINE_SEGS].distanceTo(L.pts[0]), TUNE.lineLength, 0.4), 'ran out to the full ' + TUNE.lineLength + ' m and became a rope');
  ungrip(0); frame(1 / 72, 60);
});

suite('difficulty, speed and enemy count: three on you at once, a Nausicaan among them', () => {
  resetAll(); frame(); SETTINGS.calisEnemies = 3; SETTINGS.calisDifficulty = 'warrior'; SETTINGS.calisSpeed = 1.2;
  setProgram('calisthenics'); frame(); beginNow8();
  const live = warriors.filter(W => W.state !== 'off');
  assert(live.length === 3, 'three enemies');
  assert(live.some(W => W.kind === 'nausicaan') && live.some(W => W.kind === 'klingon'), 'a mixed squad');
  const N = live.find(W => W.kind === 'nausicaan'), K = live.find(W => W.kind === 'klingon');
  assert(N.def.eye > K.def.eye && N.hpMax === 4 + 1 && K.hpMax === 3 + 1, 'the Nausicaan is taller and tougher; Warrior difficulty adds a hit to each');
  assert(near(K.tempo, 1.25 * 1.2, 1e-9) && near(N.tempo, 1.25 * 1.2 * 1.2, 1e-9), 'tempo: difficulty × speed × kind');
  assert(N.rig.g.children.some(c => c.name === 'TuskL') && N.rig.g.children.some(c => c.name === 'SpikeR1'), 'tusks and spiked pauldrons');
  assert(N.blade.name === 'EnemySword' && N.poses === SWORD_POSE, 'a long blade in one hand');
  frame(1 / 72, 30);
  const d01 = live[0].pos.distanceTo(live[1].pos), d02 = live[0].pos.distanceTo(live[2].pos);
  assert(d01 > 0.8 && d02 > 0.8, 'they keep room for each other');
  quitToMenu(); frame();
  SETTINGS.calisEnemies = 1; SETTINGS.calisDifficulty = 'officer'; SETTINGS.calisSpeed = 1.0;
});

suite('headshots do double; a blade kill to the head takes the head off, to the body takes an arm', () => {
  resetAll(); frame(); setProgram('calisthenics'); frame(); beginNow8();
  const W = warriors[0]; openUp(W);
  const hp0 = W.hp; const head = warriorHeadPos(W, new THREE.Vector3());
  warriorStruck(W, head, 'test', true, null);
  assert(W.hp === hp0 - 2, 'a headshot takes two');
  W.chipCd = 0; W.state = 'recover'; W.timer = 5;
  // the killing blow with a bat'leth to the head
  const b = arms.batleth; b.userData.samples.forEach((o, k) => o.getWorldPosition(b.userData.prev[k]));
  const gibs0 = gibs.length;
  warriorStruck(W, head, 'blade', true, b);
  assert(W.state === 'dead' && W.severed.has('Head'), 'dead, and the head is off');
  assert(gibs.length > gibs0 && !W.rig.head.visible, 'the head flies as a gib and is gone from the rig');
  frame(1 / 72, 72 * 3);
  const W2 = warriors[0]; openUp(W2);
  const body = warriorCenter(W2, new THREE.Vector3()); body.x += 0.25;
  W2.hp = 1; warriorStruck(W2, body, 'blade', false, b);
  assert(W2.state === 'dead' && (W2.severed.has('UpperArmR') || W2.severed.has('UpperArmL')), 'an arm came off on the side it was struck');
  frame(1 / 72, 72 * 3);
  quitToMenu(); frame();
  assert(gibs.length === 0, 'the lobby clears the gibs');
});

suite('a thrown knife sticks in an open enemy and rides it until you pull it out', () => {
  resetAll(); frame(); setProgram('calisthenics'); frame(); beginNow8();
  const W = warriors[0]; openUp(W);
  const k = knife(1); const c = warriorCenter(W, new THREE.Vector3());
  k.position.copy(c).add(new THREE.Vector3(0, 0, 0.6)); k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, -1));
  launch(k, new THREE.Vector3(0, 0, -6), new THREE.Vector3(1, 0, 0), 0); k.userData.dropped = false;
  frame(1 / 72, 12);
  assert(k.userData.holder === 'stuck' && k.userData.stuckTo === W, 'in the warrior (' + k.userData.holder + ')');
  const p0 = k.position.clone(); W.pos.x += 0.5; frame();
  assert(k.position.distanceTo(p0) > 0.4, 'it moved with him');
  handAtWorld(0, k.position); settle(); grip(0);
  assert(heldBy(0) === k && !k.userData.stuckTo, 'pulled out');
  ungrip(0); frame(1 / 72, 60); quitToMenu(); frame();
});

suite('starting levels: the range at wave 4, Velocity at speed 3', () => {
  resetAll(); frame(); SETTINGS.startWave = 4; SETTINGS.startSpeed = 3;
  beginNow8(); assert(game.wave === 4, 'range starts at wave 4'); quitToMenu(); frame();
  setProgram('velocity'); frame(); beginNow8();
  assert(game.wave === 3 && near(VEL.speed, TUNE.discSpeed * 1.12 * 1.12, 1e-6), 'Velocity starts at speed 3, disc faster');
  quitToMenu(); frame(); setProgram('range'); SETTINGS.startWave = 1; SETTINGS.startSpeed = 1;
});
