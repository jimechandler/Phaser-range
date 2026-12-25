suite('the pause menu carries every setting: stick picks a row, turns it, and it applies', () => {
  enterVR(); resetAll(); frame();
  handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'begin').mesh)); settle(); handFire(hands[1], true, 'trigger'); game.pips = 50;
  setPause(true);
  assert(game.paused && pausePanel.mesh.visible, 'card up');
  assert(PAUSE_ROWS.length >= 12 && PAUSE_ROWS[0].key === 'phaserVol', 'phaser volume first, a dozen rows after');
  pauseMenu.row = 0; pauseMenu.top = 0;
  const v0 = SETTINGS.phaserVol; pauseAdjust(1);
  assert(near(SETTINGS.phaserVol, Math.min(1, v0 + 0.05)), 'first row: phaser volume up a notch (' + SETTINGS.phaserVol + ')');
  pauseMove(1); assert(pauseMenu.row === 1, 'down a row');
  const m0 = SETTINGS.musicVol; pauseAdjust(-1); assert(near(SETTINGS.musicVol, Math.max(0, m0 - 0.05)), 'music down a notch');
  pauseMenu.row = PAUSE_ROWS.findIndex(r => r.key === 'calisWorld'); assert(PAUSE_ROWS[pauseMenu.row].key === 'calisWorld', 'the world row');
  pauseAdjust(1); assert(SETTINGS.calisWorld === 'qonos', 'turned to Qonos'); pauseAdjust(1); assert(SETTINGS.calisWorld === 'arena', 'and round to the arena');
  const tel = PAUSE_ROWS.findIndex(r => r.key === 'telegraph'); pauseMenu.row = tel; pauseMenu.top = 0;
  const t0 = SETTINGS.telegraph; pauseAdjust(-1);
  assert(near(SETTINGS.telegraph, Math.max(0.35, t0 - 0.05)) && near(TUNE.telegraph, SETTINGS.telegraph), 'telegraph turned and applied live');
  pauseAdjust(1);
  for (let k = 0; k < PAUSE_ROWS.length + 2; k++) pauseMove(1);
  assert(pauseMenu.row === (tel + PAUSE_ROWS.length + 2) % PAUSE_ROWS.length && pauseMenu.top + PAUSE_VISIBLE > pauseMenu.row, 'wraps and scrolls');
  assert(JSON.parse(localStorage.getItem('phaserRange.settings')).telegraph === SETTINGS.telegraph, 'saved');
  SETTINGS.phaserVol = v0; SETTINGS.musicVol = m0; applySettings();
  setPause(false); quitToMenu(); frame();
});

suite('the music: a loop per room, ducked on pause, off when you leave', () => {
  resetAll(); frame();
  assert(Music.tracks().join() === 'lobby,range,velocity,calisthenics', 'four loops');
  // no AudioContext in the harness: the sequencer must stay silent without throwing
  Music.play('range'); assert(Music.playing() === null, 'no context, no music, no error');
  Music.setVolume(0.5); Music.duck(true); Music.duck(false); Music.stop();
});

suite('two worlds for the ruins: the arena at high noon, Qonos by lava', () => {
  resetAll(); frame();
  SETTINGS.calisWorld = 'arena'; setProgram('calisthenics'); frame();
  assert(calisArena.visible && !calisQonos.visible && !stage.visible, 'arena up, no stage ring');
  assert(scene.background.getHex() === 0xa9b8ea && keyLight.intensity > 1 && keyLight.position.y > 8, 'daylight, sun overhead');
  const cols = calisArena.children.find(c => c.name === 'ArenaColumns'), dark = calisArena.children.find(c => c.name === 'ArenaShadowColumns');
  assert(cols && dark && cols.count + dark.count > 60 && calisArena.children.length < 12, 'the ruins run out to the horizon, in a handful of draw calls (' + (cols.count + dark.count) + ' pieces, ' + calisArena.children.length + ' objects)');
  SETTINGS.calisWorld = 'qonos'; applyProgram(); frame();
  assert(calisQonos.visible && !calisArena.visible, 'Qonos up');
  assert(scene.background.getHex() === 0x05060c && keyLight.color.g > keyLight.color.r, 'night, green moonlight');
  const names = calisQonos.children.map(c => c.name);
  assert(names.includes('GreenMoon') && names.includes('Stars') && names.filter(n => n.startsWith('Volcano')).length >= 6 && names.filter(n => /^LavaPool\d+$/.test(n)).length === 5, 'moon, stars, volcanoes, five lava pools');
  assert(lavaLights.length === 5 && lavaLights.every(L => L.light.intensity > 0), 'the pools carry the light');
  const i0 = lavaLights[0].light.intensity; frame(1 / 72, 4);
  assert(lavaLights[0].light.intensity !== i0, 'and it flickers');
  // the physics wall is gone in the open worlds
  const n = new THREE.Vector3(); const d = surfaceDepth(new THREE.Vector3(12, 1, 0), 0.04, n);
  assert(d < 0, 'twelve metres out is still open ground');
  SETTINGS.calisWorld = 'arena'; setProgram('range'); frame();
  assert(!calisArena.visible && !calisQonos.visible && stage.visible && scene.background.getHex() === 0x07070c, 'back to the holodeck');
});
