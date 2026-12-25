/* v0.28, the second pass: three bugs found by the parallel review — a wrong room code left the page
   a guest for good, a hooked disc was re-served off the line, and lights that hid mid-program
   made three.js rebuild its shaders */
const fakePeer = () => { const made = []; const P = function () { this._h = {}; made.push(this); };
  P.prototype.on = function (ev, fn) { (this._h[ev] = this._h[ev] || []).push(fn); };
  P.prototype.emit = function (ev, a) { (this._h[ev] || []).forEach(f => f(a)); };
  P.prototype.connect = function () { return { open: false, _h: {}, on(ev, fn) { (this._h[ev] = this._h[ev] || []).push(fn); }, send() {}, close() {} }; };
  P.prototype.destroy = function () { this.destroyed = true; };
  return { P, made }; };

suite('a wrong room code: NO ROOM, and the page is a solo player again', () => {
  enterVR(); resetAll(); frame(); Net.drop('NO LINK');
  const { P, made } = fakePeer(); globalThis.Peer = P;
  Net.join('4321'); frame();
  assert(Net.role === 'guest' && Net.state === 'loading', 'hailing: a guest for the moment');
  assert(!authority(), 'and not the authority while the hail is out');
  const peer = made[0]; peer.emit('open'); frame();
  assert(Net.state === 'connecting' && !authority(), 'the channel is opening');
  peer.emit('error', { type: 'peer-unavailable' }); frame();
  assert(/NO ROOM 4321/.test(Net.status), 'told so: ' + Net.status);
  assert(Net.role === null && !Net.active && peer.destroyed, 'the hail is abandoned, the peer destroyed');
  assert(authority(), 'the world is ours again');
  // and BEGIN runs a program that moves
  handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); frame();
  assert(game.phase === 'playing' && game.running, 'the range began');
  const before = remote.pos.clone(); frame(1 / 72, 90);
  assert(remote.pos.distanceTo(before) > 0.05, 'the drone moves (' + remote.pos.distanceTo(before).toFixed(2) + ' m in 90 frames)');
  quitToMenu(); frame(); delete globalThis.Peer;
});

suite('a hail nobody answers is given up', () => {
  enterVR(); resetAll(); frame(); Net.drop('NO LINK');
  const { P, made } = fakePeer(); globalThis.Peer = P;
  const timers = [], realST = setTimeout; globalThis.setTimeout = (fn, ms) => { timers.push({ fn, ms }); return 0; };
  Net.join('9999'); made[0].emit('open');
  globalThis.setTimeout = realST; frame();
  assert(!authority() && Net.state === 'connecting', 'a guest while hailing');
  const t = timers.find(x => x.ms === TUNE.hailTimeout);
  assert(!!t, 'a ' + TUNE.hailTimeout + ' ms timeout is armed');
  t.fn(); frame(); delete globalThis.Peer;
  assert(Net.role === null && authority() && /NO ANSWER FROM 9999/.test(Net.status), 'given up after the timeout: ' + Net.status);
});

suite('a disc on the hook is not re-served', () => {
  enterVR(); resetAll(); frame(); setProgram('velocity');
  handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); game.pips = 50; frame(1 / 72, 120);
  const D = VEL.discs.find(x => x.live); assert(!!D, 'a live disc');
  D.hooked = true; D.live = false; D.serveT = 0.01; D.mesh.position.set(0.5, 1.4, -1.0);
  const p = D.mesh.position.clone(); frame(1 / 72, 40);
  assert(!D.live && D.hooked && D.mesh.position.distanceTo(p) < 1e-6, 'it hangs where the line left it; the court did not launch it');
  D.hooked = false; D.serveT = 0.01; frame(1 / 72, 10);
  assert(D.live, 'off the hook, the serve clock runs again');
  quitToMenu(); frame();
});

suite('lights hold their count inside a program', () => {
  const lightsOn = () => { let n = 0; scene.traverse(o => { if (o.isLight && o.visible) n++; }); return n; };
  const visibleLights = () => { const out = []; const walk = (o, vis) => { vis = vis && o.visible !== false; if (vis && o.isLight) out.push(o); (o.children || []).forEach(c => walk(c, vis)); }; walk(scene, true); return out.length; };
  enterVR(); resetAll(); frame();
  assert(remote.glow.parent === scene, 'the drone\'s glow is the scene\'s, not the hull\'s');
  assert(DISC_LAMPS.length === 2 && DISC_LAMPS.every(l => l.parent === scene), 'two disc lamps in the scene');
  assert(VEL.discs.every(D => !D.lamp), 'discs carry no lights of their own');
  // the range: kill the drone — its hull hides, the light count does not change
  handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); game.pips = 50; frame(1 / 72, 10);
  const n0 = visibleLights();
  remote.hull = 0.1; damageRemote(5, 'test'); frame(1 / 72, 5);
  assert(remote.state === 'dead' && !remote.g.visible, 'the drone is down');
  assert(visibleLights() === n0 && remote.glow.intensity === 0, 'same count of lights (' + n0 + '); the glow is only dark');
  frame(1 / 72, 72 * 4);
  assert(remote.state !== 'dead' && visibleLights() === n0, 'and the same after it respawns');
  quitToMenu(); frame(); setProgram('velocity');
  handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); game.pips = 50; frame(1 / 72, 10);
  const n1 = visibleLights();
  frame(1 / 72, 72 * 20);
  assert(visibleLights() === n1, 'twenty seconds of Velocity, serves and splits: still ' + n1 + ' lights (discs: ' + VEL.discs.length + ')');
  const lit = DISC_LAMPS.filter(l => l.intensity > 0).length, live = VEL.discs.filter(D => D.live).length;
  assert(lit === Math.min(2, live), 'the lamps are lent to the live discs (' + lit + ' lit for ' + live + ' live)');
  quitToMenu(); frame();
});
