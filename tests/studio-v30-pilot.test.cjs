const assert=require('node:assert/strict');
global.window=global;
for(const name of ['symbols','coverage','edit','core'])require('../tools/aht-studio-'+name+'-pilot.js');
const S=StudioSymbols.devices,C=StudioCoverage,E=StudioEdit;
const dev=S.config.devices.find(d=>d.key==='apind'),m={id:1,page:1,type:'apind',x:100,y:100,size:1,rot:0,mount:'wall',showRange:true},settings={inchesPerFt:.25};
for(const mount of ['ceiling','wall','pole']){const p=S.iconParts({...dev,mount,direction:90},100,100,18);assert.equal(p.texts.length,1);assert.equal(p.texts[0].s,'AP');assert.equal(p.polys.length,mount==='wall'?2:1);}
const g=C.geometry('devices',m,dev,settings,1);assert.equal(g.polys.length,3);assert(g.polys.every(p=>p.pts[0][0]===100&&p.pts[0][1]===100&&p.pts.every(q=>q[1]<=100+1e-9)));
const omni={...m,mount:'ceiling'},h=C.apHandles(omni,settings,1);assert.equal(h.length,12);const altered=C.apReshape(omni,3,20,0,settings,1);assert(altered.wifiShape[3]>1);assert.deepEqual(C.rings({...m,wifiRings:[8,2,1]}),[8,8,8]);assert.notDeepEqual(C.geometry('devices',altered,dev,settings,1),C.geometry('devices',omni,dev,settings,1));
assert.equal(C.geometry('devices',{...m,showRange:false},dev,settings,1).polys.length,0);
const a={...m,studioGroup:3},b={...a,id:2,x:140},bounds={width:600,height:800},ds={devices:{markers:[a,b]}};
assert.equal(E.members([a,b],a).length,2);const moved=E.groupTranslate([a,b],10,20,bounds);assert.equal(moved[0].x,110);assert.equal(moved[1].x-moved[0].x,40);const copies=E.paste([a,b].map(m=>({d:'devices',m})),ds,2,200,200,bounds).map(v=>v.m);assert(copies[0].studioGroup!==a.studioGroup);assert.equal(copies[0].studioGroup,copies[1].studioGroup);assert.equal(copies[1].x-copies[0].x,40);E.normalizeGroups([copies[0]]);assert.equal(copies[0].studioGroup,undefined);
console.log('AP mounts, coverage shapes, and persistent group geometry passed');
