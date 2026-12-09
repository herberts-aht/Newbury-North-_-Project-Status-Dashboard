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

const apControls=C.controls('devices',m,dev,settings,1,12);assert.deepEqual(apControls.map(h=>h.k),['coverage-direction','coverage-angle','coverage-reach']);const dir=apControls[0], rr=apControls[2];const turnedAP=C.adjustControl('devices',m,dev,settings,1,dir.k,150,100,dir.x,dir.y);assert.equal(turnedAP.rot,90);assert.deepEqual(turnedAP.wifiRings,m.wifiRings);assert.equal(turnedAP.wifiAngle,m.wifiAngle);const extendedAP=C.adjustControl('devices',m,dev,settings,1,rr.k,rr.x+10,100+2*(rr.y-100),rr.x,rr.y);assert.equal(extendedAP.coverageSize,6);assert.equal(extendedAP.rot,0);
const pir={type:'oswall',x:100,y:100,rot:0,showRange:true,fov:90,coverageSize:3},pd=StudioSymbols.lighting.config.devices.find(d=>d.key==='oswall');const pc=C.controls('lighting',pir,pd,settings,1,10);assert.equal(pc.length,3);const angle=pc[1];const wide=C.adjustControl('lighting',pir,pd,settings,1,angle.k,150,100,angle.x,angle.y);assert.equal(wide.fov,180);assert.equal(wide.rot,0);assert.equal(wide.coverageSize,3);
