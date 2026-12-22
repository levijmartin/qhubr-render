import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {energyModel} from '../h200/lab-core.js';
test('ported scenario ledger remains consistent and validates input',()=>{const m=energyModel({});assert.equal(m.baseline.facilityKW,7200);assert.equal(m.research.gpuKW,3468);assert.throws(()=>energyModel({gpus:-1}));assert.equal(energyModel({eligible:0,overhead:0,throughput:1}).research.kWh,m.baseline.kWh);});
test('hologram provides controls, disclaimer, and dashboard return',async()=>{const h=await readFile(new URL('../h200/lab.html',import.meta.url),'utf8');for(const x of ['id="holo"','id="motion"','id="rotate-left"','id="rotate-right"','../index.html#overview','No H200 is connected'])assert.ok(h.includes(x));assert.ok(!h.includes('assets/h200-concept.jpg'));});
