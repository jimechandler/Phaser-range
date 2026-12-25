const beginPad = () => lobbyPads.find(p => p.id === 'begin').mesh;
suite('a running program saves itself and RESUME brings it back with the kit', () => {
  enterVR(); resetAll(); frame(); clearSave();
  assert(!loadSave(), 'nothing saved to start');
  handAtWorld(0, tableWorld(knife(1))); settle(); grip(0); handAtWorld(0, slotWorld(5)); settle(); ungrip(0);
  handAtWorld(0, tableWorld(arms.p32)); settle(); grip(0); handAtWorld(0, slotWorld(1)); settle(); ungrip(0);
  handAtWorld(1, worldOf(beginPad())); settle(); handFire(hands[1], true, 'trigger'); game.pips = 50;
  game.score = 1234; game.wave = 4; game.pips = 2;
  frame(1 / 72, 72 * 6);
  assert(!!loadSave() && loadSave().score >= 1234, 'autosaved within six seconds (' + (loadSave() || {}).score + ')');
  game.score = 1500; game.pips = 2;
  setPause(true);
  assert(loadSave().score === 1500 && loadSave().wave === 4 && loadSave().pips === 2, 'pause saved the latest');
  quitToMenu(); frame();
  assert(game.phase === 'select' && loadSave(), 'in the lobby, the save is still there');
  // wreck the kit so RESUME has to rebuild it
  recallLoose(false); ARMS.forEach(w => returnToTable(w)); refreshHeld(); frame();
  handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'resume').mesh)); settle(); handFire(hands[1], true, 'trigger');
  assert(game.phase === 'playing' && game.running, 'resumed');
  assert(game.score === 1500 && game.wave === 4 && game.pips === 2, 'score, wave and pips restored');
  assert(knife(1).userData.holder === 'holster5' && arms.p32.userData.holder === 'holster1', 'kit back where it was');
  frame(1 / 72, 5);
});

suite('a finished run goes in the record and clears the save', () => {
  const runs0 = bestFor('range').runs.length;
  game.pips = 1; game.score = 4321; game.wave = 7;
  onPlayerHit();
  assert(game.over && !loadSave(), 'over: no save to resume');
  assert(bestFor('range').best === 4321 && bestFor('range').bestWave === 7, 'best score and wave recorded');
  assert(bestFor('range').runs.length === Math.min(5, runs0 + 1) && bestFor('range').runs[0].score === 4321, 'the run is at the top of the book');
  quitToMenu(); frame();
  handAtWorld(1, worldOf(lobbyPads.find(p => p.id === 'resume').mesh)); settle(); handFire(hands[1], true, 'trigger');
  assert(game.phase === 'select', 'nothing to resume');
  handAtWorld(1, worldOf(beginPad())); settle(); handFire(hands[1], true, 'trigger'); game.pips = 1; game.score = 100;
  onPlayerHit();
  assert(bestFor('range').best === 4321 && bestFor('range').runs[0].score === 100, 'a lesser run is logged but does not beat the record');
  quitToMenu(); frame();
});
