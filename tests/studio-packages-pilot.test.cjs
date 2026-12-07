require('../tools/aht-studio-packages-pilot.js');const assert=require('node:assert/strict'),P=globalThis.StudioPackages;
const l=P.plan('2200_Gordon_V1','lighting'),d=P.plan('2200_Gordon_V1','devices'),m=P.plan('2200_Gordon_V1','master');
assert.equal(l.tool,'Lighting Keypads PIR');assert.equal(d.tool,'Device Locations');assert.equal(m.tool,'Integrated Design Studio');
for(const p of [l,d,m]){assert.deepEqual(p.files.map(f=>f.kind),['marked-up','editable','source']);assert.equal(new Set(p.files.map(f=>f.name)).size,3);}
assert.notEqual(l.stem,d.stem);assert.throws(()=>P.plan('','master'));assert.throws(()=>P.plan('X','bad'));console.log('Revision package contract checks passed');
