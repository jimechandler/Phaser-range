suite('refresh rate: asks the session for the nearest supported rate; auto leaves it alone', () => {
  const calls = [];
  const sess = { supportedFrameRates: new Float32Array([72, 90, 120]), updateTargetFrameRate(r) { calls.push(r); return Promise.resolve(); }, addEventListener() {}, end() {} };
  renderer.xr._session = sess;
  SETTINGS.refresh = 'auto'; applyRefresh();
  assert(calls.length === 0, 'auto: no request');
  SETTINGS.refresh = '60'; applyRefresh();
  assert(calls.length === 1 && calls[0] === 72, '60 requested → 72, the nearest the headset offers (' + calls[0] + ')');
  SETTINGS.refresh = '120'; applyRefresh();
  assert(calls[1] === 120, '120 when it is offered');
  assert(refreshNote.indexOf('72/90/120') === 0, 'the diag line lists what the headset offers (' + refreshNote + ')');
  SETTINGS.refresh = 'auto';
});
suite('the panel measures the frame rate it is actually getting', () => {
  frame(1 / 72, 200);
  assert(near(fpsAvg, 72, 1.5), 'about 72 at 72 Hz frames (' + fpsAvg.toFixed(1) + ')');
  frame(1 / 120, 300);
  assert(near(fpsAvg, 120, 2), 'tracks 120 (' + fpsAvg.toFixed(1) + ')');
});
