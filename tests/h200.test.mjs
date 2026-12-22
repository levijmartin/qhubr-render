import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {energyModel} from '../h200/lab-core.js';
test('ported scenario ledger remains consistent and validates input',()=>{const m=energyModel({});assert.equal(m.baseline.facilityKW,7200);assert.equal(m.research.gpuKW,3468);assert.throws(()=>energyModel({gpus:-1}));assert.equal(energyModel({eligible:0,overhead:0,throughput:1}).research.kWh,m.baseline.kWh);});
test('hologram provides controls, disclaimer, and dashboard return',async()=>{const h=await readFile(new URL('../h200/lab.html',import.meta.url),'utf8');for(const x of ['id="holo"','id="motion"','id="rotate-left"','id="rotate-right"','../index.html#overview','No H200 is connected'])assert.ok(h.includes(x));assert.ok(!h.includes('assets/h200-concept.jpg'));});

test('lab shortcut spans the card grid instead of displacing utilization',async()=>{const html=await readFile(new URL('../index.html',import.meta.url),'utf8');const css=await readFile(new URL('../css/style.css',import.meta.url),'utf8');assert.ok(html.includes('class="lab-shortcut"'));assert.match(css,/\.cards > \.lab-shortcut\{grid-column:1 \/ -1/);});

test('energy recycling legend explains colors and hypothetical scope',async()=>{const html=await readFile(new URL('../h200/lab.html',import.meta.url),'utf8');for(const text of ['ENERGY RECYCLING','Cyan ↑:','Gold ↓:','Hypothetical recovered energy returned for reuse','Real systems still require power and incur losses.'])assert.ok(html.includes(text));});
