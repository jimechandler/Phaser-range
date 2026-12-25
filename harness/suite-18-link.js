/* two worlds, one link: this context hosts; a second context is the guest (reached through run) */
const G = makeWorld('guest');
const g = (src) => G.run(src);
const both = (n = 1) => { for (let k = 0; k < n; k++) { frame(); g('frame()'); } };
const [connH, connG] = loopback(); const [fastH, fastG] = loopback();
G.sandbox.__conn = connG; G.sandbox.__fast = fastG;

suite('the link: a host and a guest say hello and see each other', () => {
  enterVR(); resetAll(); frame();
  g("enterVR(); resetAll(); frame();");
  assert(Net.state === 'idle' && Net.status === 'NO LINK', 'no link to start');
  Net.attach(connH, 'host', fastH); g("Net.attach(__conn, 'guest', __fast)");
  assert(Net.active && Net.role === 'host' && g("Net.active && Net.role === 'guest'"), 'both ends up');
  assert(Net.fast === fastH && g("Net.fast === __fast"), 'a fast channel on each side for the streams');
  assert(Net.ally.have && g("Net.ally.have"), 'hellos exchanged');
  both(8);
  assert(Net.ally.rig && Net.ally.rig.g.visible, 'the host sees the guest\'s body');
  assert(g("Net.ally.rig && Net.ally.rig.g.visible"), 'the guest sees the host\'s body');
  g("camera.position.set(1.0, 1.7, -0.5); frame(1/72, 4);"); both(8);
  const ah = Net.ally.head;
  assert(near(ah.x, 1.0, 0.01) && near(ah.y, 1.7, 0.01) && near(ah.z, -0.5, 0.01), 'the guest\'s head is where the guest put it (' + ah.x.toFixed(2) + ', ' + ah.y.toFixed(2) + ', ' + ah.z.toFixed(2) + ')');
  assert(PLAYERS[1].present && PLAYERS[1].head.distanceTo(ah) < 1e-9, 'and counts as the second player');
});

suite('the guest carries what it holds, and the host sees the ghost of it', () => {
  g("handAtWorld(0, tableWorld(knife(1))); settle(); grip(0); placeHand(0, 0.4, 1.3, -0.3); frame(1/72, 3);");
  both(8);
  const gh = Net.ghosts.dktahg1;
  assert(gh && gh.visible, 'a ghost knife on the host');
  assert(Net.remoteBlades.length === 1 && Net.remoteBlades[0] === gh, 'the host tests it as a blade');
  const gp = g('[knife(1).position.x, knife(1).position.y, knife(1).position.z]');
  both(6);
  assert(Math.hypot(gh.position.x - gp[0], gh.position.y - gp[1], gh.position.z - gp[2]) < 0.02, 'where the guest holds it');
});

suite('the host runs the program: BEGIN on the host starts it for both', () => {
  g("handAtWorld(0, slotWorld(0)); settle(); ungrip(0); handAtWorld(0, tableWorld(arms.fc)); settle(); grip(0);");
  handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); game.pips = 50;
  both(8);
  assert(g("game.phase === 'playing' && game.running && game.program === 'range'"), 'the guest is in the range too');
  assert(g("targets.length") === targets.length && targets.length > 0, 'the guest sees the same targets (' + targets.length + ')');
  g("handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger');");
  assert(game.phase === 'playing', 'a guest cannot restart it');
});

suite("the guest's bolt is scored on the host and the score comes back", () => {
  assert(g("heldBy(0) === arms.fc"), 'the guest brought a phaser in');
  const before = game.pops, score0 = game.score, hp0 = targets[0].userData.hp;
  const acts = []; const origOnData = Net.onData; Net.onData = (m) => { if (m.t === 'act') acts.push(m); return origOnData(m); };
  g("{ const t = targets[0].position; placeHand(0, t.x, t.y, t.z + 1.5); ctrl(0).lookAt(t); ctrl(0).rotateY(Math.PI); frame(); arms.fc.userData.battery = arms.fc.userData.batteryMax; arms.fc.userData.power = 10; fireBolt(arms.fc, 1.5); }");
  Net.onData = origOnData;
  assert(acts.length === 1 && acts[0].k === 'bolt', 'the shot arrived as a claim (' + acts.length + ')');
  assert(game.pops === before + 1 || (targets[0] && targets[0].userData.hp < hp0), 'the host registered the hit');
  both(8);
  assert(g("game.score") === game.score && game.score >= score0, 'scores agree (' + game.score + ')');
});

suite('the drone shoots whoever is nearer, and a hit on the guest is felt by the guest', () => {
  camera.position.set(0, 1.6, 6); remote.state = 'stalk';
  const gpips0 = g("game.pips");
  let hit = false;
  for (let f = 0; f < 72 * 14 && !hit; f++) {
    g("camera.position.set(remote.pos.x, 1.6, remote.pos.z + 1.2); frame();"); frame();
    if (Net.guestPips < TUNE.pips) hit = true;
  }
  assert(hit, 'the guest took a hit on the host\'s count (' + Net.guestPips + ')');
  both(8);
  assert(g("game.pips") === Net.guestPips && g("game.pips") < gpips0, 'and knows it (' + g("game.pips") + ')');
  assert(game.pips === 50, 'the host did not');
  camera.position.set(0, 1.6, 0);
});

suite('Velocity for two: the disc lights the striker\'s colour, hunts the other, and a full impact is a round', () => {
  quitToMenu(); both(8); setProgram('velocity'); both(8);
  assert(g("game.program") === 'velocity', 'the guest followed to the court');
  handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); game.pips = 50; both(8);
  frame(1 / 72, 72 * 2);
  const D = VEL.discs[0]; assert(D.live, 'disc in play');
  onDiscStruck(new THREE.Vector3(0, 0, -1), 0.3, D);
  assert(D.owner === 'local', 'the host struck it: it is the host\'s colour');
  camera.position.set(4, 1.6, 4);
  D.mesh.position.set(0, 1.6, -2.5); D.v.set(0, 0, 3); D.sinceStrike = 9;                // send it straight at the guest
  let round = false;
  for (let f = 0; f < 72 * 20 && !round; f++) { g("camera.position.set(0, 1.6, 0); frame();"); frame(); if (VEL.rounds.local === 1) round = true; }
  assert(round, 'the disc reached the guest: round to the host (rounds ' + JSON.stringify(VEL.rounds) + ', owner ' + D.owner + ', live ' + D.live + ')');
  both(8);
  assert(g("VEL.rounds.local") === 1, 'the guest knows the score');
  camera.position.set(0, 1.6, 0); quitToMenu(); both(8);
});

suite('a guest\'s thrown knife claims an impact and the host resolves it', () => {
  setProgram('calisthenics'); both(8);
  handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); game.pips = 50; both(8);
  const W = warriors[0]; W.state = 'recover'; W.timer = 9; W.chipCd = 0; W.pos.set(0, 0, -1.6); both(20);
  assert(g("warriors[0] && warriors[0].state === 'recover' && Math.hypot(warriors[0].pos.x, warriors[0].pos.z + 1.6) < 0.2"), 'the guest sees the open warrior where it is (' + g("warriors[0] ? warriors[0].state + ' ' + warriors[0].pos.x.toFixed(2) + ',' + warriors[0].pos.z.toFixed(2) : 'none'") + ')');
  const hp0 = W.hp;
  g("{ const k = knife(2); k.position.set(0, 1.2, -0.4); k.rotation.set(0,0,0); launch(k, new THREE.Vector3(0, 0, -6), new THREE.Vector3(1,0,0), 0); k.userData.dropped = false; }");
  for (let f = 0; f < 24; f++) { g("frame()"); frame(); }
  assert(W.hp < hp0, 'the host took the hit off the guest\'s knife (' + W.hp + ')');
  quitToMenu(); both(8);
});

suite('streams carry sequence numbers; a stale packet is dropped; pings measure the round trip', () => {
  both(8);
  const seq = Net.seqInPose; assert(seq > 0, 'poses have arrived in order (' + seq + ')');
  const headBefore = Net.ally.head.clone();
  Net.onData({ t: 'pose', seq: seq - 3, eye: 1.2, head: { p: [9, 9, 9], q: [0, 0, 0, 1] }, hands: [{ fp: null }, { fp: null }], beam: [] });
  assert(Net.ally.head.distanceTo(headBefore) < 1e-9, 'an out-of-order pose changed nothing');
  Net.pingClock = 5; frame(); g('frame()'); both(2);
  assert(Net.rtt >= 0 && typeof Net.rtt === 'number', 'a round trip was measured (' + Net.rtt + ' ms)');
  assert(Net.stats.tx > 0 || Net.stats.txPerS > 0, 'traffic is counted');
});

suite('the link ends cleanly on both sides', () => {
  Net.disconnect();
  assert(!Net.active && Net.state === 'idle' && !Net.ally.rig.g.visible, 'host side down, ally hidden');
  assert(!g("Net.active"), 'the guest saw it close');
  frame(1 / 72, 3);
  assert(!PLAYERS[1].present, 'one player again');
});
