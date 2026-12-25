/* v0.28: the PADD — the instructions as a grabbable slate — and the wrist display that
   carries the toasts to a player in a headset */
const fakePad = (i, side) => { hands[i].src = { handedness: side, gamepad: { buttons: [0, 1, 2, 3, 4, 5].map(() => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] } }; return hands[i].src.gamepad; };
const stick = (gp, x, y, n = 2) => { gp.axes[2] = x; gp.axes[3] = y; frame(1 / 72, n); };

suite('the PADD lies on the table, screen up, at the front-right corner', () => {
  enterVR(); resetAll(); frame();
  const p = arms.padd;
  assert(!!p && p.userData.def.padd && !p.userData.def.isGun, 'it is in the armory, and it is no weapon');
  assert(p.name === 'PADD' && ['PaddScreen', 'PaddBody', 'PaddBar'].every(nm => p.children.some(c => c.name === nm)), 'its parts are named');
  const a = p.userData.tableAnchor;
  assert(a.position.x > 1.0 && a.position.z > 0.3, 'front-right corner of the table (' + a.position.x.toFixed(2) + ', ' + a.position.z.toFixed(2) + ')');
  const n = new THREE.Vector3(0, 0, 1).applyQuaternion(a.quaternion);
  assert(n.y > 0.99, 'screen up');
  assert(PADD_PAGES.length >= 8 && PADD_PAGES.every(pg => pg[0] && pg[1].length), 'pages of instructions, each titled');
});

suite('held like a phone: the screen faces the palm side, mirrored for the left hand', () => {
  enterVR(); resetAll(); frame();
  fakePad(1, 'right'); fakePad(0, 'left');
  handAtWorld(1, tableWorld(arms.padd)); settle(); grip(1); frame();
  assert(arms.padd.userData.holder === 'hand1', 'the right hand took it');
  const screenR = new THREE.Vector3(0, 0, 1).applyQuaternion(arms.padd.quaternion);
  assert(screenR.dot(fistAxis(1, [-1, 0, 0])) > 0.9, 'right hand: the screen faces the fist\'s −X (the palm)');
  const upR = new THREE.Vector3(0, 1, 0).applyQuaternion(arms.padd.quaternion);
  assert(upR.dot(fistAxis(1, [0, 1, 0])) > 0.9, 'the top of the page is up out of the fist');
  ungrip(1); frame();
  handAtWorld(0, arms.padd.getWorldPosition(new THREE.Vector3())); settle(); grip(0); frame();
  assert(arms.padd.userData.holder === 'hand0', 'the left hand took it back');
  const screenL = new THREE.Vector3(0, 0, 1).applyQuaternion(arms.padd.quaternion);
  assert(screenL.dot(fistAxis(0, [1, 0, 0])) > 0.9, 'left hand: the screen faces the fist\'s +X (that palm)');
  ungrip(0); frame();
  hands[0].src = null; hands[1].src = null;
});

suite('the thumbstick turns the page; it wraps both ways', () => {
  enterVR(); resetAll(); frame();
  const gp = fakePad(1, 'right');
  handAtWorld(1, tableWorld(arms.padd)); settle(); grip(1); frame();
  paddScreen.page = 0; stick(gp, 0, 0);
  stick(gp, 0, -1); assert(paddScreen.page === 1, 'stick forward: next page');
  stick(gp, 0, 0); stick(gp, 0, -1); assert(paddScreen.page === 2, 'and again, once per push');
  stick(gp, 0, -1, 4); assert(paddScreen.page === 2, 'holding it does not keep turning');
  stick(gp, 0, 0); stick(gp, 0, 1); assert(paddScreen.page === 1, 'stick back: previous page');
  stick(gp, 0, 0); stick(gp, 0, 1); stick(gp, 0, 0); stick(gp, 0, 1);
  assert(paddScreen.page === PADD_PAGES.length - 1, 'back past the first wraps to the last');
  stick(gp, 0, 0); stick(gp, 0, -1); assert(paddScreen.page === 0, 'forward past the last wraps to the first');
  stick(gp, 0, 0); ungrip(1); frame(); hands[1].src = null;
});

suite('let go gently and it hangs in the air; throw it and it flies', () => {
  enterVR(); resetAll(); frame();
  handAtWorld(1, tableWorld(arms.padd)); settle(); grip(1); frame();
  placeHand(1, 0.4, 1.4, -0.5); settle(12);
  const before = arms.padd.position.clone();
  ungrip(1); frame(1 / 72, 30);
  assert(arms.padd.userData.holder === 'stuck', 'parked: a holodeck projection, hanging where it was left');
  assert(arms.padd.position.distanceTo(before) < 0.02, 'it stays put — no gravity (' + arms.padd.position.distanceTo(before).toFixed(3) + ')');
  assert(arms.padd.visible, 'and it is still there to read');
  // taken again from the air
  handAtWorld(1, arms.padd.position); settle(); grip(1); frame();
  assert(arms.padd.userData.holder === 'hand1', 'gripped out of the air');
  // a throw: a fast swing and release
  for (let k = 0; k < 6; k++) { placeHand(1, 0.4, 1.4, -0.5 - k * 0.06); frame(); }
  ungrip(1); frame();
  assert(arms.padd.userData.holder === 'flight', 'a swing and release throws it');
  frame(1 / 72, 90);
  assert(arms.padd.userData.holder !== 'flight' && arms.padd.userData.holder !== 'hand1', 'and it comes to rest somewhere (' + arms.padd.userData.holder + ')');
  const screen = new THREE.Vector3(0, 0, 1).applyQuaternion(arms.padd.quaternion);
  if (arms.padd.userData.holder === 'table' || arms.padd.userData.dropped) assert(screen.y > 0.9, 'it lands face up');
  resetAll();
});

suite('a program starting brings a parked PADD along, on a holster', () => {
  enterVR(); resetAll(); frame();
  handAtWorld(1, tableWorld(arms.padd)); settle(); grip(1); frame();
  placeHand(1, 0.4, 1.4, -0.5); settle(12); ungrip(1); frame();
  assert(arms.padd.userData.holder === 'stuck', 'parked');
  handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); frame();
  assert(game.phase === 'playing', 'the program began');
  const h = arms.padd.userData.holder;
  assert(/^holster[0-3]$/.test(h), 'the PADD clipped to a free holster (' + h + ')');
  resetAll(); quitToMenu(); frame();
});

suite('the wrist display: every toast lands on the bracer, with the score and the pips', () => {
  enterVR(); resetAll(); frame();
  const rig = avatar.rig;
  assert(rig && rig.bracers.right.face && rig.bracers.right.face.name === 'WristDisplay' && rig.bracers.left.face, 'a display on each bracer');
  assert(rig.bracers.right.face.material === wristDisplay.mat && rig.bracers.right.face.material.name === 'Mat_WristDisplay', 'both read the one canvas');
  assert(rig.bracers.right.bezel && rig.bracers.right.bezel.name === 'WristBezel', 'with a bezel');
  frame(1 / 72, 3);
  const faceN = new THREE.Vector3(0, 0, 1).applyQuaternion(rig.bracers.right.face.getWorldQuaternion(new THREE.Quaternion()));
  const portN = rig.bracers.right.port.getWorldPosition(new THREE.Vector3()).sub(rig.bracers.right.g.getWorldPosition(new THREE.Vector3())).normalize();
  assert(faceN.dot(portN) < -0.9, 'it faces away from the port — the top of the forearm, where a watch sits');
  const was = wristDisplay.tex.needsUpdate = false;
  toast('TEST · ON THE WRIST');
  assert(lastToast === 'TEST · ON THE WRIST' && perf - lastToastAt < 0.1, 'the toast is remembered with its time');
  frame(1 / 72, 2);
  assert(wristDisplay.tex.needsUpdate === true || wristClock === 0, 'the display redrew for it (' + was + ')');
  assert(toastEl.textContent === 'TEST · ON THE WRIST', 'the page toast still shows too');
});

suite('desktop: 0 takes the PADD, the brackets page it', () => {
  quitToMenu(); renderer.xr.isPresenting = false; startProgram('desk'); frame(1 / 72, 3);
  deskKeyDown({ code: 'Digit0', preventDefault() {} });
  frame();
  assert(heldBy(2) === arms.padd, 'the desk hand holds the PADD');
  paddScreen.page = 0;
  deskKeyDown({ code: 'BracketRight', preventDefault() {} });
  assert(paddScreen.page === 1, '] turns forward');
  deskKeyDown({ code: 'BracketLeft', preventDefault() {} });
  assert(paddScreen.page === 0, '[ turns back');
  deskKeyDown({ code: 'KeyX', preventDefault() {} }); frame();
  assert(heldBy(2) !== arms.padd, 'X lets it go');
  deskKeyDown({ code: 'KeyB', preventDefault() {} }); frame();
  const first = heldBy(2);
  for (let k = 0; k < ARMORY.length; k++) deskKeyDown({ code: 'KeyB', preventDefault() {} });
  assert(!!first && !first.userData.def.padd && !heldBy(2).userData.def.padd, 'B steps the rack and skips the PADD');
  resetAll();
});
