import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile, readdir } from 'node:fs/promises';
import { build } from '../scripts/build.mjs';
import { createServer } from '../scripts/serve.mjs';
const source = await readFile(new URL('../js/engine.js', import.meta.url), 'utf8');
const engine = vm.runInNewContext(source + '; Engine');
test('integrators produce finite, low-drift harmonic trajectories', () => {
  for (const method of ['verlet', 'ruth', 'rk4']) {
    const result = engine.run(2000, 0.01, method);
    assert.ok(Number.isFinite(result.E)); assert.ok(result.rel < 0.001);
    assert.equal(result.path.length, 2001);
  }
});
test('shape gate classifies interior, exterior and boundary', () => {
  assert.equal(engine.gate(engine.depth([0,0,0]), 0.01), 'Safe');
  assert.equal(engine.gate(engine.depth([0,-2,0]), 0.01), 'Hold');
  assert.equal(engine.gate(0, 0.01), 'Undecided');
});
test('default orbit and simulated power remain finite', () => {
  const orbit = engine.kerr(0.9, 8, 35 * Math.PI / 180, 0.88);
  assert.ok(orbit.path.length > 1); assert.ok(Number.isFinite(orbit.E));
  assert.ok(orbit.path.every(point => point.every(Number.isFinite)));
  const power = engine.power(3600, 0.6);
  assert.ok(Number.isFinite(power.draw));
  assert.ok(power.lim.every(value => value >= 250 && value <= 700));
});
test('build and HTTP routes serve only public dashboard files', async () => {
  await build();
  assert.deepEqual((await readdir(new URL('../dist/', import.meta.url))).sort(), ['404.html','css','data','h200','index.html','js']);
  assert.deepEqual(await readdir(new URL('../dist/data/', import.meta.url)), []);
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    for (const [path, mime] of [['/','text/html'],['/css/style.css','text/css'],['/js/engine.js','text/javascript'],['/js/app.js','text/javascript'],['/h200/lab.html','text/html'],['/h200/holo.js','text/javascript'],['/h200/lab-core.js','text/javascript'],['/h200/holo.css','text/css'],['/h200/chip-background.svg','image/svg+xml']]) {
      const res = await fetch(base + path); assert.equal(res.status, 200);
      assert.ok(res.headers.get('content-type').startsWith(mime));
      assert.ok((await res.text()).length > 100);
    }
    for (const path of ['/python/h200_collector.py','/.git/config','/.env','/data/h200.json','/private-reference/design/1-dashboard.jpg','/unknown']) {
      const res = await fetch(base + path);
      assert.equal(res.status, 404);
      if (path === '/unknown') {
        const body = await res.text();
        assert.ok(body.includes('Page not found'));
        assert.ok(body.includes('QHUB:R dashboard'));
      }
    }
    assert.equal((await fetch(base, {method:'POST'})).status, 405);
    assert.equal((await fetch(base, {method:'HEAD'})).status, 200);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
