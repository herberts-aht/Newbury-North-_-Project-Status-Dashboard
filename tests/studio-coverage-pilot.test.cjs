require('../tools/aht-studio-coverage-pilot.js');const assert=require('node:assert/strict'),C=globalThis.StudioCoverage;
const settings={inchesPerFt:.25},d={preview:'cone',color:'#123456'},m={type:'oswall',x:100,y:200,showRange:true,coverageSize:2,fov:90,rot:0};
const a=C.spec('lighting',m,d,settings);assert.equal(a.angle,90);assert(Math.abs(a.radius-15.3)<1e-9);assert.equal(a.cone,true);
const g=C.geometry('lighting',m,d,settings);assert.deepEqual(g.polys[0].pts[0],[100,200]);assert.equal(g.polys[0].pts.length,30);assert.equal(g.polys[0].fo,.1);
assert.equal(C.geometry('lighting',{...m,showRange:false},d,settings).polys.length,0);assert.equal(C.spec('devices',{type:'tv'},d,settings),null);
assert.equal(C.spec('devices',{type:'speaker',mount:'ceiling'},d,settings).angle,360);assert.equal(C.spec('lighting',{...m,fov:360},d,settings).cone,false);console.log('Studio coverage tests passed');
