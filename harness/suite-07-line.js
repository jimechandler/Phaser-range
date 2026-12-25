const L0 = () => lines[0];
const lostKnifeAt = (n, x, y, z) => { const k = knife(n); returnToTable(k); k.position.set(x, y, z); k.rotation.set(0, 0, 0); k.userData.holder = 'stuck'; return k; };

suite('grip with something in reach takes it; the line only fires from an empty hand with nothing near', () => {
  enterVR(); resetAll(); frame();
  handAtWorld(0, tableWorld(knife(1))); settle(); grip(0);
  assert(heldBy(0) === knife(1) && !lineActive(0), 'took the knife, no line');
  ungrip(0); frame(1 / 72, 120);
});

suite('cast toward a lost knife: it homes, latches, reels it into the still-squeezing hand', () => {
  resetAll(); frame(); game.phase = 'playing'; game.running = true; game.pips = 50; stageTable.visible = false;
  const k = lostKnifeAt(2, 0.3, 0.06, -3.2);        // lying on the floor three metres out
  placeHand(0, 0.2, 1.3, -0.2); ctrl(0).rotation.set(-0.35, 0, 0);   // pointing forward and a little down
  settle();
  grip(0);
  const L = L0();
  assert(L.state === 'cast' && L.target === k, 'cast, aimed at the knife');
  assert(L.rope.visible && L.hook.visible, 'rope and hook are drawn');
  let latchedAt = -1, homeAt = -1;
  for (let f = 0; f < 240; f++) { frame(1 / 72);
    if (latchedAt < 0 && L.state === 'reel') latchedAt = f;
    if (heldBy(0) === k) { homeAt = f; break; } }
  assert(latchedAt >= 0, 'latched (' + latchedAt + ' frames)');
  assert(homeAt > latchedAt, 'reeled home in ' + homeAt + ' frames');
  assert(heldBy(0) === k && k.userData.holder === 'hand0', 'knife is in the hand');
  frame(1 / 72, 30);
  assert(L.state === 'idle' && !L.rope.visible, 'line put away');
  ungrip(0); frame(1 / 72, 120);
});

suite('let go of grip mid-reel: the weapon falls where it was and the line retracts', () => {
  resetAll(); frame(); game.phase = 'playing'; game.running = true; stageTable.visible = false;
  const k = lostKnifeAt(3, 0, 0.06, -3.0);
  placeHand(0, 0, 1.3, -0.2); ctrl(0).rotation.set(-0.35, 0, 0); settle();
  grip(0);
  const L = L0();
  for (let f = 0; f < 200 && L.state !== 'reel'; f++) frame(1 / 72);
  assert(L.state === 'reel' && k.userData.holder === 'tethered', 'on the hook');
  frame(1 / 72, 5);
  const where = k.position.clone();
  ungrip(0);
  assert(k.userData.holder === 'flight' && k.userData.dropped, 'dropped off the hook');
  assert(k.position.distanceTo(where) < 0.05, 'right where it was');
  frame(1 / 72, 120);
  assert(L.state === 'idle', 'line retracted');
  assert(k.userData.holder === 'stuck', 'knife back on the floor');
});

suite('cast at nothing: after the cast it is a rope dart on a 7 m line, and the hook hits like a blade', () => {
  resetAll(); frame(); game.phase = 'playing'; game.running = true; stageTable.visible = false;
  ARMS.forEach(w => { if (isLost(w)) returnToTable(w); });
  targets.forEach(t => t.position.set(9, 6, 9)); remote.pos.set(-9, 6, -9); remote.base.copy(remote.pos);   // nothing to hook up there
  placeHand(0, 0, 1.4, 0); ctrl(0).rotation.set(0.6, Math.PI, 0); settle();   // pointing up and away from anything
  grip(0);
  const L = L0();
  assert(L.state === 'cast' && !L.target, 'a plain cast');
  frame(1 / 72, 90);
  assert(L.state === 'whip', 'now a whip');
  const N = LINE_SEGS;
  for (let f = 0; f < 200; f++) { frame(1 / 72); assert(L.pts[N].distanceTo(worldOf(ctrl(0))) <= TUNE.lineLength + 0.05, 'hook never beyond the rope'); if (f === 199) break; }
  // a strike: give the hook speed with a target in its path
  // the hook is lying slack on the floor now; flick it sideways through a target — it hooks it
  const tip = L.pts[N].clone(); L.prev[N].copy(tip).add(new THREE.Vector3(0.06, 0, 0));
  spawnTarget(); const t = targets[targets.length - 1]; t.position.copy(tip).add(new THREE.Vector3(-0.04, 0, 0));
  frame(1 / 72);
  assert(L.state === 'reel' && L.caught && L.caught.kind === 'target' && t.userData.hooked === L, 'the hook took the target');
  frame(1 / 72, 40);
  assert(t.position.distanceTo(L.pts[N]) < 1e-6 && L.pts[N].distanceTo(worldOf(ctrl(0))) < TUNE.hookArm + 0.6, 'hauled in to about arm\'s length (' + L.pts[N].distanceTo(worldOf(ctrl(0))).toFixed(2) + ' m)');
  ungrip(0); frame(1 / 72, 60);
  assert(L.state === 'idle', 'let go: reeled in');
});

suite('the lobby recalls a hooked weapon and puts the line away', () => {
  resetAll(); frame(); game.phase = 'playing'; game.running = true; stageTable.visible = false;
  const k = lostKnifeAt(4, 0, 0.06, -3.0);
  placeHand(0, 0, 1.3, -0.2); ctrl(0).rotation.set(-0.35, 0, 0); settle(); grip(0);
  for (let f = 0; f < 200 && L0().state !== 'reel'; f++) frame(1 / 72);
  assert(k.userData.holder === 'tethered', 'hooked');
  quitToMenu(); frame();
  assert(L0().state === 'idle' && k.userData.holder === 'table', 'line idle, knife on the table');
  ungrip(0);
});

suite('desktop: T casts from the viewmodel, T again reels in', () => {
  game.mode = 'desk'; setupDesk(); refreshHeld(); game.phase = 'select';
  castLine(2);
  assert(lineActive(2), 'cast');
  releaseLine(2); frame(1 / 72, 60);
  assert(!lineActive(2), 'retracted');
  game.mode = 'vr';
});
