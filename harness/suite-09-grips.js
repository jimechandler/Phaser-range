const axisOf = (w, local) => new THREE.Vector3(...local).applyQuaternion(w.quaternion);
const gripAxis = (i, local) => fistAxis(i, local);

suite("d'k tahg in the fist: blade up out of the top of the fist, edge forward, guard above the palm", () => {
  enterVR(); resetAll(); frame();
  // the fist frame itself: pitched back off the aim ray by 90-fistTilt, centred behind and below the ray's origin
  ctrl(0).rotation.set(0, 0, 0); frame();
  const up = fistAxis(0, [0, 1, 0]), fwd = fistAxis(0, [0, 0, -1]);
  assert(near(Math.acos(up.dot(new THREE.Vector3(0, 0, -1))) * 180 / Math.PI, TUNE.fistTilt, 1e-6) && up.y > 0.5, 'fist up is ' + TUNE.fistTilt + '° above the ray, leaning forward');
  assert(fwd.y < 0 && fwd.z < 0, 'knuckles face forward and down');
  assert(near(fistCenter(0).z - worldOf(ctrl(0)).z, 0.05, 1e-6) && near(fistCenter(0).y - worldOf(ctrl(0)).y, -0.02, 1e-6), 'fist centre behind and below the ray origin');
  const k = knife(1);
  handAtWorld(0, tableWorld(k)); settle(); grip(0);
  ctrl(0).rotation.set(0.4, 0.3, -0.2); frame();
  const blade = axisOf(k, [0, 0, -1]), edge = axisOf(k, [1, 0, 0]), flat = axisOf(k, [0, 1, 0]);
  assert(near(blade.dot(gripAxis(0, [0, 1, 0])), 1, 1e-6), 'blade along the grip +Y (up out of the fist)');
  assert(near(edge.dot(gripAxis(0, [0, 0, -1])), 1, 1e-6), 'edge out of the knuckles');
  assert(near(Math.abs(flat.dot(gripAxis(0, [1, 0, 0]))), 1, 1e-6), 'flat of the blade against the palm');
  const guard = k.position.clone().sub(fistCenter(0));
  assert(near(guard.dot(gripAxis(0, [0, 1, 0])), 0.05, 1e-6) && near(guard.length(), 0.05, 1e-6), 'guard 5 cm above the fist centre');
  ungrip(0); frame(1 / 72, 120);
});

suite("bat'leth one-handed: the centre bar runs through the fist, points forward, plate edge-on", () => {
  resetAll(); frame();
  const b = arms.batleth;
  handAtWorld(0, tableWorld(b)); settle(); grip(0);
  ctrl(0).rotation.set(-0.3, 0.5, 0.1); frame();
  const bar = axisOf(b, [1, 0, 0]), points = axisOf(b, [0, 0, -1]), plateN = axisOf(b, [0, 1, 0]);
  assert(near(Math.abs(bar.dot(gripAxis(0, [0, 1, 0]))), 1, 1e-6), 'bar along the handle axis of the fist');
  assert(near(points.dot(gripAxis(0, [0, 0, -1])), 1, 1e-6), 'points out of the knuckles');
  assert(near(Math.abs(plateN.dot(gripAxis(0, [1, 0, 0]))), 1, 1e-6), 'plate normal through the palm');
  assert(b.position.distanceTo(fistCenter(0)) < 1e-6, 'the bar sits in the fist');
  ungrip(0); frame(1 / 72, 120);
});

suite("bat'leth two-handed: spans the palms and rolls with the main wrist; points face away from you", () => {
  resetAll(); frame();
  const b = arms.batleth;
  handAtWorld(0, tableWorld(b)); settle(); grip(0);
  // fists with their handle axis along the bar (between the hands), knuckles forward
  placeHand(0, -0.25, 1.3, -0.4); placeHand(1, 0.25, 1.3, -0.4);
  ctrl(0).rotation.set(0, 0, -Math.PI / 2); ctrl(1).rotation.set(0, 0, -Math.PI / 2); settle(); grip(1);
  assert(b.userData.support === 1, 'both hands on');
  frame();
  const bar = axisOf(b, [1, 0, 0]), points = axisOf(b, [0, 0, -1]);
  const between = fistCenter(1).sub(fistCenter(0)).normalize();
  assert(near(Math.abs(bar.dot(between)), 1, 1e-6), 'bar runs palm to palm');
  const away = b.position.clone().sub(camera.getWorldPosition(new THREE.Vector3())); away.y = 0; away.normalize();
  assert(points.dot(away) > 0.5, 'points away from the head (' + points.dot(away).toFixed(2) + ')');
  const n0 = axisOf(b, [0, 1, 0]).clone();
  ctrl(0).rotation.set(0.9, 0, -Math.PI / 2); frame();   // roll the main wrist about the bar
  const n1 = axisOf(b, [0, 1, 0]);
  assert(n0.dot(n1) < 0.9, 'the plate rolled with the wrist (' + n0.dot(n1).toFixed(2) + ')');
  ungrip(1); ungrip(0); frame(1 / 72, 120);
});

suite('phasers still ride the aim ray unchanged', () => {
  resetAll(); frame();
  handAtWorld(0, tableWorld(arms.fc)); settle(); grip(0);
  ctrl(0).rotation.set(0.2, -0.4, 0); frame();
  assert(arms.fc.position.distanceTo(worldOf(ctrl(0))) < 1e-6, 'at the controller origin');
  const q = ctrl(0).getWorldQuaternion(new THREE.Quaternion());
  assert(Math.abs(arms.fc.quaternion.dot(q)) > 0.999999, 'with the controller orientation');
  ungrip(0); frame(1 / 72, 120);
});
