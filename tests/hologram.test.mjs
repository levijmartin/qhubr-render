import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const source=(await readFile(new URL('../h200/holo.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/,'');
function setup(still){
 let callback;let arcs=0;
 const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}}),arc(...args){assert.ok(args.every(Number.isFinite));arcs++;},ellipse(...args){assert.ok(args.every(Number.isFinite));},moveTo(...args){assert.ok(args.every(Number.isFinite));},lineTo(...args){assert.ok(args.every(Number.isFinite));}}, {get:(o,k)=>k in o?o[k]:(()=>{})});
 const elements=new Map();
 const get=id=>{if(!elements.has(id))elements.set(id,{value:'1',setAttribute(){},addEventListener(){},getContext:()=>ctx});return elements.get(id);};
 const document={hidden:false,getElementById:get,addEventListener(){}};
 const context=vm.createContext({document,matchMedia:()=>({matches:still,addEventListener(){}}),defaults:{},energyModel:()=>{throw Error('stub');},requestAnimationFrame:cb=>{callback=cb;},queueMicrotask});
 vm.runInContext(source,context);
 return {run:code=>vm.runInContext(code,context),get,document,frame:t=>callback(t),state:()=>vm.runInContext('({phase,angle,paused})',context),arcs:()=>arcs};
}
test('core and pulses render; pause and reset control all animation',()=>{const h=setup(false);assert.ok(h.arcs()>0);h.frame(40);assert.ok(h.state().phase>0);h.get('motion').onclick();const p=h.state().phase;h.frame(80);assert.equal(h.state().phase,p);h.get('rotate-right').onclick();assert.equal(h.state().phase,p);h.get('view-reset').onclick();assert.equal(h.state().phase,0);});
test('reduced motion and hidden page keep core pulses still',()=>{const h=setup(true);h.frame(40);assert.equal(h.state().phase,0);h.get('motion').onclick();h.document.hidden=true;h.frame(80);assert.equal(h.state().phase,0);});

test('chip texture, package edges and pins render before pyramid while scene remains',()=>{
 const h=setup(true);
 const result=h.run(`(()=>{
  const order=[];let segments=0;
  const originalLine=line,originalTexture=chipTexture;
  chipTexture=()=>order.push('texture');line=()=>segments++;
  chipPackage();chipTexture=originalTexture;line=originalLine;
  circuitFloor=()=>order.push('floor');blueMist=()=>order.push('mist');
  chipPackage=()=>order.push('package');energyCore=()=>order.push('pyramid');
  draw();return {order,segments};
 })()`);
 assert.equal(result.segments,48); // 12 package edges + 36 external pins.
 assert.deepEqual(Array.from(result.order),['texture','floor','mist','package','pyramid','mist']);
});
