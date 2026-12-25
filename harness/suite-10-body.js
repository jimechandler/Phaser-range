const bodyPart = (rig, name) => rig.g.children.find(c => c.name === name);
const aimHandAt = (i, target) => { ctrl(i).lookAt(target); ctrl(i).rotateY(Math.PI); };   // the aim ray is −Z
const buttonWorld = (key, value) => {
  const b = wardrobe.buttons.find(b => b.key === key && b.value === value);
  const lx = ((b.x + b.w / 2) / wardrobe.cv.width - 0.5) * WARDROBE_W, ly = (0.5 - (b.y + b.h / 2) / wardrobe.cv.height) * WARDROBE_H;
  return wardrobe.panel.localToWorld(new THREE.Vector3(lx, ly, 0));
};

suite('the body: hung from the headset, feet on the floor, fists at the palms', () => {
  enterVR(); resetAll(); frame();
  const rig = avatar.rig;
  assert(rig && rig.g.visible, 'the body shows in VR');
  assert(avatar.dummy.g.visible, 'the mannequin stands in the lobby');
  assert(rig.g.children.every(c => c.name), 'every part is named');
  camera.position.set(0.3, 1.6, -0.2); placeHand(0, 0.0, 1.2, -0.5); placeHand(1, 0.6, 1.3, -0.5); frame(1 / 72, 30);
  const bootL = bodyPart(rig, 'BootL'), torso = bodyPart(rig, 'Torso'), fistL = bodyPart(rig, 'FistL'), fistR = bodyPart(rig, 'FistR');
  assert(bootL.position.y < 0.08 && bootL.position.y > 0, 'boots on the floor (' + bootL.position.y.toFixed(3) + ')');
  assert(torso.position.y < 1.6 - 0.2 && torso.position.y > 1.0, 'torso hangs below the head');
  assert(Math.hypot(torso.position.x - 0.3, torso.position.z - (-0.2 + BODY.torsoZ * rig.s)) < 0.05, 'torso under the head, set back a little');
  const iL = handForSide('left'), iR = handForSide('right');
  assert(fistL.position.distanceTo(fistCenter(iL)) < 1e-6 && fistR.position.distanceTo(fistCenter(iR)) < 1e-6, 'fists sit exactly at the fist centres');
  const brL = avatar.rig.bracers.left, brR = avatar.rig.bracers.right;
  assert(brL && brR && brL.g.visible, 'bracers on both wrists');
  assert(brL.g.position.distanceTo(fistL.position) < 0.09 && brL.g.position.distanceTo(fistL.position) > 0.05, 'bracer sits just up the forearm from the fist');
  const port = brL.portAnchor.getWorldPosition(new THREE.Vector3());
  assert(port.distanceTo(brL.g.position) > 0.05, 'port stands off the wrist');
  const upperL = bodyPart(rig, 'UpperArmL'), foreL = bodyPart(rig, 'ForearmL');
  assert(near(upperL.scale.y, BODY.upperArm * rig.s, 1e-6) && near(foreL.scale.y, BODY.forearm * rig.s, 1e-6), 'arm segments keep their lengths');
});

suite('crouching bends the knees; standing tall calibrates the body', () => {
  const rig = avatar.rig;
  camera.position.set(0, 1.6, 0); frame(1 / 72, 5);
  const kneeZ0 = bodyPart(rig, 'ShinL').position.z, thighL = bodyPart(rig, 'ThighL');
  camera.position.set(0, 1.05, 0); frame(1 / 72, 5);
  const kneeZ1 = bodyPart(rig, 'ShinL').position.z;
  assert(kneeZ1 < kneeZ0 - 0.1, 'knees came forward in the crouch (' + (kneeZ0 - kneeZ1).toFixed(2) + ' m)');
  assert(bodyPart(rig, 'BootL').position.y < 0.08, 'feet stayed on the floor');
  assert(near(thighL.scale.y, BODY.thigh * rig.s, 1e-6), 'thigh length unchanged');
  camera.position.set(0, 1.84, 0); frame(1 / 72, 5);
  assert(near(avatar.stand, 1.84, 1e-6) && near(rig.s, 1.15, 1e-6), 'a taller stand rescales the body (' + rig.s.toFixed(3) + ')');
  camera.position.set(0, 1.6, 0); avatar.stand = 1.6; frame();
});

suite('the wardrobe: point at a button, pull the trigger, and both you and the mannequin change', () => {
  resetAll(); frame();
  assert(AVATAR.uniform === 'pants' && AVATAR.affiliation === 'starfleet', 'defaults: Starfleet trousers');
  assert(bodyPart(avatar.rig, 'Combadge') && !bodyPart(avatar.rig, 'Skirt'), 'a combadge, no skirt');
  placeHand(0, 0.2, 1.3, -0.3); aimHandAt(0, buttonWorld('uniform', 'skirt')); frame();
  assert(lobbyPointers[0].line.visible, 'the pointer shows on the panel');
  handFire(hands[0], true, 'trigger');
  assert(AVATAR.uniform === 'skirt', 'skirt chosen');
  assert(bodyPart(avatar.rig, 'Skirt') && bodyPart(avatar.dummy, 'Skirt'), 'the skant is on you and the mannequin');
  aimHandAt(0, buttonWorld('affiliation', 'empire')); handFire(hands[0], true, 'trigger');
  assert(AVATAR.affiliation === 'empire', 'Empire chosen');
  assert(bodyPart(avatar.rig, 'PauldronL') && bodyPart(avatar.rig, 'Tasset8') && !bodyPart(avatar.rig, 'Skirt'), 'pauldrons and an armoured tasset now');
  aimHandAt(0, buttonWorld('species', 'human')); handFire(hands[0], true, 'trigger');
  assert(AVATAR.species === 'human' && bodyPart(avatar.dummy, 'Hair').geometry.parameters[1] < 0.2, 'human: short hair on the mannequin');
  assert(!bodyPart(avatar.dummy, 'ForeheadRidge'), 'and no ridge');
  aimHandAt(0, buttonWorld('gender', 'female')); handFire(hands[0], true, 'trigger');
  assert(AVATAR.gender === 'female' && near(avatar.rig.D.shoulder, 0.17), 'proportions follow');
  assert(SETTINGS.avatar && SETTINGS.avatar.uniform === 'skirt' && SETTINGS.avatar.affiliation === 'empire', 'remembered with the settings');
  // a trigger pull at empty space beside the panel changes nothing
  placeHand(0, 1.5, 1.3, 0.5); ctrl(0).rotation.set(0, Math.PI / 2, 0); handFire(hands[0], true, 'trigger');
  assert(AVATAR.gender === 'female', 'nothing changed');
  // back to defaults for the rest of the suites
  ['gender', 'species', 'affiliation', 'uniform'].forEach(k => setAvatarOption(k, AVATAR_OPTIONS[k][0][0]));
  assert(bodyPart(avatar.dummy, 'ForeheadRidge') && bodyPart(avatar.rig, 'Combadge'), 'defaults restored: Klingon, Starfleet');
});

suite('the mannequin and console leave with the lobby; the body stays', () => {
  handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); game.pips = 50; frame();
  assert(!avatar.dummy.g.visible && !wardrobe.g.visible, 'gone during the program');
  assert(avatar.rig.g.visible, 'you still have a body');
  quitToMenu(); frame();
  assert(avatar.dummy.g.visible && wardrobe.g.visible, 'back in the lobby');
});
