const beginNow = () => { handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); game.pips = 50; };
const padOf = (id) => worldOf(lobbyPads.find(p => p.id === id).mesh);
suite('calisthenics: the pad loads it, forces Klingon armor, and hides Starfleet weapons on the table', () => {
  enterVR(); resetAll(); frame();
  setAvatarOption('affiliation', 'starfleet');
  handAtWorld(0, padOf('calisthenics')); settle(); handFire(hands[0], true, 'trigger');
  assert(game.program === 'calisthenics' && AVATAR.affiliation === 'empire', 'loaded, armor is the Empire\'s');
  frame();
  assert(!arms.fc.visible && !arms.rifle.visible && arms.batleth.visible && knife(1).visible && arms.disruptor.visible, 'only Klingon arms on the table');
  assert(calisProps.visible && !remote.g.visible && !court.visible, 'the ruins are up');
  handAtWorld(0, tableWorld(arms.fc)); settle(); grip(0);
  assert(!heldBy(0) || heldBy(0) !== arms.fc, 'a phaser cannot be taken');
  ungrip(0); frame(1 / 72, 30);
  setAvatarOption('affiliation', 'starfleet');
  assert(AVATAR.affiliation === 'empire', 'the wardrobe refuses Starfleet here');
});

suite('BEGIN sends any Starfleet weapon on your body back to the table', () => {
  setProgram('range'); frame();
  handAtWorld(0, tableWorld(arms.tng)); settle(); grip(0); handAtWorld(0, slotWorld(0)); settle(); ungrip(0);
  handAtWorld(0, tableWorld(knife(2))); settle(); grip(0); handAtWorld(0, slotWorld(4)); settle(); ungrip(0);
  handAtWorld(0, padOf('calisthenics')); settle(); handFire(hands[0], true, 'trigger');
  beginNow();
  assert(game.running && game.program === 'calisthenics', 'running');
  assert(arms.tng.userData.holder === 'table' && knife(2).userData.holder !== 'holster4', 'phaser returned, the sash emptied');
  const hipL = HOLSTERS.findIndex(h => h.id === 'hipL'), hipR = HOLSTERS.findIndex(h => h.id === 'hipR'), backL = HOLSTERS.findIndex(h => h.id === 'backL');
  assert(holsterOccupant(hipL) && holsterOccupant(hipL).userData.def.id === 'dktahg' && holsterOccupant(hipR) && holsterOccupant(hipR).userData.def.id === 'dktahg', 'a knife on each hip');
  assert(holsterOccupant(backL) === arms.batleth, 'the bat\'leth over the left shoulder');
  assert(HOLSTERS.slice(4).every((h, k) => !holsterOccupant(k + 4)), 'nothing on the sash');
  frame(); assert(!sash.visible, 'and no sash');
  assert(warriors[0].state === 'approach' && warriors[0].rig.g.visible && warriors[0].blade.visible, 'the warrior is out');
  assert(game.wave === 1 && calis.level === 1, 'level 1');
});

suite('the warrior closes, winds up and swings; a still target gets hit, a parry stops it', () => {
  const pips0 = game.pips;
  camera.position.set(0, 1.6, 0);
  let sawTelegraph = false, sawSwing = false, hit = false;
  for (let f = 0; f < 72 * 12; f++) { frame(1 / 72);
    if (warriors[0].state === 'telegraph') sawTelegraph = true;
    if (warriors[0].state === 'swing') sawSwing = true;
    if (game.pips < pips0) { hit = true; break; } }
  assert(sawTelegraph && sawSwing, 'it wound up and swung');
  assert(hit, 'standing still, you took the hit');
  assert(warriors[0].pos.distanceTo(new THREE.Vector3(0, 0, 0)) < 2.4, 'it came in close (' + warriors[0].pos.length().toFixed(2) + ' m)');
  // now parry: hold a knife in front of the chest and wait for the next swing
  handAtWorld(0, slotWorld(0)); grip(0);
  assert(heldBy(0) && heldBy(0).userData.def.id === 'dktahg', 'knife drawn from the hip');
  const parries0 = game.parries;
  for (let f = 0; f < 72 * 14; f++) {
    // a guard: the knife 30 cm out in front of the chest, blade up through the height of the sweep
    const dir = warriors[0].pos.clone().sub(new THREE.Vector3(0, 0, 0)); dir.y = 0; dir.normalize();
    placeHand(0, dir.x * 0.30, 1.30, dir.z * 0.30); ctrl(0).rotation.set(0, 0, 0);
    frame(1 / 72);
    if (game.parries > parries0) break;
  }
  assert(game.parries === parries0 + 1, 'parried the next swing');
});

suite('hit it while it is open: three hits fell it, the next comes at level 2, and RESUME keeps the level', () => {
  const kills0 = game.kills;
  let struck = 0;
  for (let f = 0; f < 72 * 40 && game.kills === kills0; f++) {
    frame(1 / 72);
    if (warriors[0].state === 'recover' && warriors[0].chipCd <= 0) { warriorStruck(warriors[0], null, 'test', false, null); struck++; }
  }
  assert(game.kills === kills0 + 1, 'felled it after ' + struck + ' hits');
  assert(struck === 3, 'it took exactly three');
  let respawned = false;
  for (let f = 0; f < 72 * 3; f++) { frame(1 / 72); if (warriors[0].state === 'approach' && calis.level === 2) { respawned = true; break; } }
  assert(respawned && game.wave === 2 && near(warriors[0].tempo, (1 + CALIS.tempoPerLevel) * warriors[0].def.tempo, 1e-9), 'level 2, faster');
  setPause(true); quitToMenu(); frame();
  assert(warriors.every(W => W.state === 'off' && !W.rig.g.visible), 'warriors gone in the lobby');
  handAtWorld(1, padOf('resume')); settle(); handFire(hands[1], true, 'trigger');
  assert(game.running && game.program === 'calisthenics' && calis.level === 2 && game.kills === 1, 'resumed at level 2 with the kill');
  quitToMenu(); frame();
});

suite('a disruptor bolt on the open warrior counts as a hit', () => {
  resetAll(); frame(); setProgram('calisthenics'); frame();
  handAtWorld(0, tableWorld(arms.disruptor)); settle(); grip(0);
  beginNow();
  const W = warriors[0]; W.state = 'recover'; W.timer = 5; W.pos.set(0, 0, -2.0); W.chipCd = 0; frame();
  const hp0 = W.hp;
  arms.disruptor.userData.battery = arms.disruptor.userData.batteryMax;
  const c = warriorCenter(W, new THREE.Vector3());
  placeHand(0, 0, 1.2, 0); ctrl(0).lookAt(c); ctrl(0).rotateY(Math.PI); frame();
  fireBolt(arms.disruptor, 0.5);
  assert(W.hp === hp0 - 1, 'the bolt landed (hp ' + W.hp + ')');
  ungrip(0); quitToMenu(); frame(); setProgram('range');
});
