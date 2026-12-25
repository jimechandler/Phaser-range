'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const THREE = require('./fake-three.js');

const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);

let pass = 0, fail = 0; const failures = [];

/* — a world: the page booted into a fresh vm context with the thinnest DOM that lets it run — */
function makeWorld(tag) {
  const els = {};
  const mkEl = (id) => els[id] || (els[id] = { id, textContent: '', innerHTML: '', hidden: false, disabled: false, value: '', checked: false,
    href: '', style: {}, dataset: {}, _cls: new Set(), _ev: {},
    classList: { add(c) { els[id]._cls.add(c); }, remove(c) { els[id]._cls.delete(c); }, toggle(c, on) { on ? els[id]._cls.add(c) : els[id]._cls.delete(c); }, contains(c) { return els[id]._cls.has(c); } },
    addEventListener(t, f) { (els[id]._ev[t] = els[id]._ev[t] || []).push(f); }, setAttribute() {}, getAttribute() { return null; } });
  const ctx2d = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : (t[k] = k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? (txt) => ({ width: String(txt).length * 9 }) : () => {})), set: (t, k, v) => { t[k] = v; return true; } });
  const progBtns = ['range', 'velocity', 'calisthenics'].map(p => { const e = mkEl('prog-' + p); e.dataset.prog = p; return e; });
  const pips = [0, 1, 2].map(i => mkEl('pip' + i));
  const document = {
    getElementById: mkEl, querySelector: (sel) => { const e = mkEl('q:' + sel); e.insertBefore = () => {}; e.querySelector = () => null; return e; },
    querySelectorAll: (sel) => sel === '.prog' ? progBtns : sel === '.pip' ? pips : [],
    createElement: () => ({ width: 0, height: 0, getContext: ctx2d }),
    body: { appendChild() {} }, addEventListener() {}, exitPointerLock() {}, write() {}, pointerLockElement: null, activeElement: null,
  };
  const store = {};
  const sandbox = {
    THREE, document, console, setTimeout, clearTimeout, setInterval, clearInterval, Math, JSON, Number, String, Array, Object, Infinity, NaN, Promise, Error, TypeError, Set, Map, RegExp, Date,
    atob: (b) => Buffer.from(b, 'base64').toString('binary'), Uint8Array, Int16Array, Uint16Array, Float32Array, ArrayBuffer,
    navigator: {}, location: { href: 'https://example.test/', protocol: 'https:' },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener() {}, self: null, top: null,
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.top = sandbox;
  const ctx = vm.createContext(sandbox);
  scripts.forEach((src, i) => vm.runInContext(src, ctx, { filename: (tag || 'index.html') + '#script' + i }));
  sandbox.assert = (cond, msg) => { if (cond) pass++; else { fail++; failures.push((tag ? tag + ': ' : '') + msg); } };
  sandbox.near = (a, b, eps = 1e-3) => Math.abs(a - b) <= eps;
  sandbox.suite = (name, fn) => { const f0 = fail; try { fn(); } catch (e) { fail++; failures.push(name + ' threw: ' + (e.stack || e)); }
    console.log((fail === f0 ? '  ok   ' : '  FAIL ') + name); };
  sandbox.require_fs_write = (txt) => fs.writeFileSync('/tmp/poses.json', txt);
  const world = { sandbox, ctx, run: (src, file) => vm.runInContext(src, ctx, { filename: file || 'inline' }) };
  return world;
}

/* — a loopback "connection": two ends, each with send / on / close, messages cloned through JSON — */
function loopback() {
  const mk = () => ({ open: true, loopback: true, _h: {}, _peer: null, _q: [],
    on(ev, fn) { (this._h[ev] = this._h[ev] || []).push(fn); if (ev === 'data') { const q = this._q; this._q = []; q.forEach(m => fn(m)); } },
    send(obj) { const m = JSON.parse(JSON.stringify(obj)); const o = this._peer; if (!o) return;
      if (o._h.data) o._h.data.forEach(f => f(m)); else o._q.push(m); },
    close() { if (!this.open) return; this.open = false; const o = this._peer; (this._h.close || []).forEach(f => f()); if (o && o.open) o.close(); } });
  const a = mk(), b = mk(); a._peer = b; b._peer = a; return [a, b];
}

const main = makeWorld();
main.sandbox.makeWorld = (tag) => { const w = makeWorld(tag); w.run(fs.readFileSync(path.join(__dirname, 'suite-00-boot.js'), 'utf8'), 'suite-00-boot.js(' + tag + ')'); return w; };
main.sandbox.loopback = loopback;

const suites = fs.readdirSync(__dirname).filter(f => /^suite-.*\.js$/.test(f)).sort();
suites.forEach(f => main.run(fs.readFileSync(path.join(__dirname, f), 'utf8'), f));
console.log(`\n${pass} assertions passed, ${fail} failed`);
failures.forEach(f => console.log('  - ' + f));
process.exit(fail ? 1 : 0);
