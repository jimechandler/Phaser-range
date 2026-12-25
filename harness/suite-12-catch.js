suite('a toss keeps its momentum; the catch keeps the pose it lands in', () => {
  enterVR(); resetAll(); frame(); game.phase = 'playing'; game.running = true; game.pips = 50; stageTable.visible = false;
  const k = knife(2);
  handAtWorld(0, new THREE.Vector3(0.2, 1.2, -0.4)); ctrl(0).rotation.set(0, 0, 0); settle();
  k.position.copy(worldOf(ctrl(0))); k.userData.holder = 'stuck'; grip(0);
  assert(heldBy(0) === k && !k.userData.custom, 'off the floor: canonical hold');
  // a gentle upward toss: hand moves up at 1.0 m/s, below throw speed
  for (let f = 0; f < 6; f++) { ctrl(0).position.y += 1.0 / 72; frame(1 / 72); }
  ungrip(0);
  assert(k.userData.holder === 'flight' && k.userData.dropped, 'a toss, not a throw');
  assert(k.userData.vel.y > 0.8, 'it left going up at hand speed (' + k.userData.vel.y.toFixed(2) + ' m/s)');
  // pull the hand away, squeeze early with the knife in the air: that arms a catch, it does not cast the line
  ctrl(0).position.x += 0.7; frame(1 / 72, 2);
  grip(0);
  assert(hands[0].catching && !lineActive(0), 'catch armed, no line');
  // bring the hand under it and let it fall into the palm
  let caught = false;
  for (let f = 0; f < 120; f++) { ctrl(0).position.copy(k.position); ctrl(0).position.y -= 0.1; frame(1 / 72); if (heldBy(0) === k) { caught = true; break; } }
  assert(caught, 'caught on the way down');
  assert([0, 1, 2, 3].includes(k.userData.holdVariant), 'held in one of the four honest holds (' + k.userData.holdVariant + ')');
  frame();
  assert(near(k.position.distanceTo(fistCenter(0).addScaledVector(fistAxis(0, [0, 1, 0]), 0.05)), 0, 1e-6), 'and it snapped to the hand: guard 5 cm up from the fist');
  ungrip(0); frame(1 / 72, 120);
});

suite('a squeeze on a flying weapon within reach catches it directly; the line still casts when nothing is in the air', () => {
  resetAll(); frame(); game.phase = 'playing'; game.running = true; stageTable.visible = false;
  const k = knife(3);
  k.position.set(0.5, 1.4, -0.5); k.rotation.set(0.3, 0.5, 0.2);
  launch(k, new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(1, 0, 0), 2);
  handAtWorld(0, k.position.clone().add(new THREE.Vector3(0.1, 0, 0))); ctrl(0).rotation.set(0, 0, 0); frame(1 / 72, 2);
  ctrl(0).position.copy(k.position).add(new THREE.Vector3(0.1, 0, 0));
  // make it arrive upside down relative to the clean hold: reversed
  k.quaternion.copy(fistQ(0)).multiply(HOLD.dktahg.q).multiply(HOLD_VARIANTS[1].q);
  grip(0);
  assert(heldBy(0) === k && k.userData.holdVariant === 1, 'caught reversed (variant ' + k.userData.holdVariant + ')');
  frame();
  const blade = new THREE.Vector3(0, 0, -1).applyQuaternion(k.quaternion);
  assert(near(blade.dot(fistAxis(0, [0, 1, 0])), -1, 1e-6), 'the blade points down out of the fist');
  ungrip(0); frame(1 / 72, 120);
  // caught the right way up: the clean hold
  k.position.set(0.5, 1.4, -0.5); launch(k, new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(1, 0, 0), 0);
  ctrl(0).position.copy(k.position).add(new THREE.Vector3(0.1, 0, 0)); frame(1 / 72, 1);
  k.quaternion.copy(fistQ(0)).multiply(HOLD.dktahg.q);
  grip(0);
  assert(heldBy(0) === k && k.userData.holdVariant === 0, 'caught clean (variant ' + k.userData.holdVariant + ')');
  ungrip(0); frame(1 / 72, 120);
  ARMS.forEach(w => { if (isLost(w)) returnToTable(w); });
  placeHand(0, 0, 1.4, 0); ctrl(0).rotation.set(0, 0, 0); settle(); grip(0);
  assert(lineActive(0), 'nothing flying: the line goes out');
  ungrip(0); frame(1 / 72, 60);
});

suite('the thumbstick trims a blade hold and it is remembered', () => {
  resetAll(); frame();
  handAtWorld(0, tableWorld(knife(4))); ctrl(0).rotation.set(0, 0, 0); settle(); grip(0); frame();
  const b0 = new THREE.Vector3(0, 0, -1).applyQuaternion(knife(4).quaternion);
  nudgeHold(knife(4), 'pitch', 20); frame();
  const b1 = new THREE.Vector3(0, 0, -1).applyQuaternion(knife(4).quaternion);
  assert(near(b0.angleTo(b1), 20 * Math.PI / 180, 1e-3), 'blade tilted 20°');
  assert(b1.dot(fistAxis(0, [0, 0, -1])) > 0.3 && Math.abs(b1.dot(fistAxis(0, [1, 0, 0]))) < 1e-6, 'toward the knuckles, not the palm');
  assert(SETTINGS.holdTweak && SETTINGS.holdTweak.dktahg.pitch === 20, 'saved');
  nudgeHold(knife(4), 'twist', 30); frame();
  const e1 = new THREE.Vector3(1, 0, 0).applyQuaternion(knife(4).quaternion);
  assert(Math.abs(e1.x) > 0.4, 'twist turned the edge (' + e1.x.toFixed(2) + ')');
  nudgeHold(knife(4), 'twist', -30);
  nudgeHold(knife(4), 'pitch', -20);
  ungrip(0); frame(1 / 72, 120);
});
