suite('the palette has no primaries left in it', () => {
  const src = [BOLT_RED.shaft, BOLT_BLUE.shaft, BOLT_GREEN.shaft].concat(TARGET_COLORS);
  const primary = (hex) => { const c = new THREE.Color(hex); const s = [c.r, c.g, c.b].sort((a, b) => b - a); return s[0] > 0.85 && s[1] < 0.25 && s[2] < 0.25; };
  assert(!src.some(primary), 'bolts and targets are secondaries (' + src.map(h => h.toString(16)).join(' ') + ')');
  assert(!primary(0xff7a2a) && primary(0xff0000), 'the test knows a primary when it sees one');
});
suite('pools: bolts, pops and beams are reused, not rebuilt', () => {
  enterVR(); resetAll(); frame();
  const n0 = boltFree.length;
  spawnBoltFx(new THREE.Vector3(0, 1.5, 0), new THREE.Vector3(0, 0, -1), 0.5, 0.2, BOLT_RED);
  const f = boltFx[boltFx.length - 1]; frame(1 / 72, 20);
  assert(boltFree.length === Math.max(n0, 1) && boltFree.includes(f), 'the bolt went back to the pool');
  spawnBoltFx(new THREE.Vector3(0, 1.5, 0), new THREE.Vector3(0, 0, -1), 0.5, 0.9, BOLT_GREEN);
  assert(boltFx[boltFx.length - 1] === f && f.g.children[0].material.color.getHex() === BOLT_GREEN.shaft && f.g.children[2].isSprite, 'and came out again, recoloured, with its glow');
  frame(1 / 72, 20);
  const p0 = popFree.length; popEffect(new THREE.Vector3(1, 1, 1), 0x7de07a); const m = popFx[popFx.length - 1].m; frame(1 / 72, 40);
  assert(popFree.includes(m) && popFree.length === Math.max(p0, 1), 'the pop shell went back too');
  assert(beamMeshes.length === 2 && beamMeshes.every(B => B.m.geometry === beamGeo), 'the beam is two persistent meshes on one geometry');
  flashBeam(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), 5, BOLT_RED);
  assert(beamMeshes[0].m.visible && near(beamMeshes[0].m.scale.y, 5), 'drawn by scaling'); frame(1 / 72, 8);
  assert(!beamMeshes[0].m.visible, 'and faded out');
  assert(targets.every(t => t.geometry === targetGeo), 'targets share one geometry');
});
