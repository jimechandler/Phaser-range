suite('the new pistols: blue bolts, green bolts, kill-only disruptor, ten bars on the TNG', () => {
  enterVR(); resetAll(); frame();
  assert(arms.p32 && arms.disruptor, 'both on the table');
  assert(arms.p32.userData.def.bolt === BOLT_BLUE && arms.disruptor.userData.def.bolt === BOLT_GREEN, 'bolt colours per weapon');
  assert(arms.fc.userData.def.bolt === BOLT_RED, 'the old ones stay red');
  const d = arms.disruptor;
  assert(d.userData.power === 10 && d.userData.fixedPower === 10 && d.userData.mode === 'bolt', 'disruptor: always high, starts on BOLT');
  changePower(d, -1); assert(d.userData.power === 10 && d.userData.mode === 'bolt', 'stick left stays BOLT; the power never moves');
  assert(near(chargeCapEnergy(d), Math.min(d.userData.batteryMax, 1.2 * 0.9), 1e-9), 'a shot is its 0.9 s window');
  const bars = arms.tng.userData.powerBars;
  assert(bars && bars.length === 10, 'ten bars on the TNG type 2');
  assert(bars.every(b => b.position.x > 0.02), 'on the right flank');
  arms.tng.userData.power = 4; updatePowerVisual(arms.tng);
  assert(bars.slice(0, 4).every(b => b.material.color.getHex() !== 0x1a1c20) && bars.slice(4).every(b => b.material.color.getHex() === 0x1a1c20), 'four lit at setting 4');
  assert(bars[0].material.color.g > bars[0].material.color.r && bars[9].userData.hue === 0, 'green at the low end, red at the high');
  arms.tng.userData.power = 5; updatePowerVisual(arms.tng);
  // the disruptor's cell comes back fast
  handAtWorld(0, tableWorld(d)); settle(); grip(0);
  handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); game.pips = 50;
  d.userData.battery = 0; frame(1 / 72, 72 * 3);
  assert(d.userData.battery > 0.6, 'three seconds gives most of a disruptor cell back (' + d.userData.battery.toFixed(2) + ')');
  ungrip(0); frame(1 / 72, 120); quitToMenu(); frame();
});

suite('a second hand on a pistol steadies it; letting go with the first passes it across', () => {
  resetAll(); frame();
  handAtWorld(0, tableWorld(arms.fc)); settle(); grip(0);
  placeHand(0, 0.3, 1.3, -0.3); frame();
  const near0 = worldOf(ctrl(0)); near0.z -= 0.15; handAtWorld(1, near0); settle(); grip(1);
  assert(heldBy(0) === arms.fc && arms.fc.userData.support === 1, 'hand 1 supports, hand 0 still holds');
  ctrl(0).rotation.set(0.3, 0.2, 0); frame();
  const q = ctrl(0).getWorldQuaternion(new THREE.Quaternion());
  assert(Math.abs(arms.fc.quaternion.dot(q)) > 0.999999 && arms.fc.position.distanceTo(worldOf(ctrl(0))) < 1e-6, 'aim still comes from the first hand');
  ungrip(0);
  assert(heldBy(1) === arms.fc && arms.fc.userData.support === null, 'passed to the second hand');
  ungrip(1); frame(1 / 72, 120);
  // a knife still goes straight across
  handAtWorld(0, tableWorld(knife(1))); settle(); grip(0);
  placeHand(0, 0.3, 1.3, -0.3); frame();
  handAtWorld(1, worldOf(ctrl(0))); settle(); grip(1);
  assert(heldBy(1) === knife(1) && !heldBy(0), 'the knife switched hands');
  ungrip(1); frame(1 / 72, 120);
});
