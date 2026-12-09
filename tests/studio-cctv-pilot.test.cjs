require('../tools/aht-studio-core-pilot.js');require('../tools/aht-studio-cctv-pilot.js');const assert=require('node:assert/strict'),C=globalThis.StudioCore,V=globalThis.StudioCCTV;
const s=C.fresh();s.source={pdfName:'synthetic.pdf',pdfHash:'test',pageCount:1,pageDimensions:{1:{width:100,height:100,rotation:0,view:[0,0,100,100]}}};const allowed=V.config.devices.filter(x=>!x.overlay).map(x=>x.key);
const pole=V.defaults({id:1,page:1,type:'pole3',x:50,y:50,rot:0},{}),route={id:2,page:1,type:'omnitrax',x:5,y:5,pts:[[5,5],[80,5],[80,80]],gap:10};s.disciplines.cctv.markers=[pole,route];const work=C.exportDiscipline(s,'cctv',allowed);assert.equal(work.version,7);assert.equal(work.markers[0].heads.length,3);assert(V.symbols(pole,10,10).polys.length>5);assert.equal(V.coverage(pole,10,{},s.source.pageDimensions[1]).polys.length,3);const rounded=V.routeParts(route,10);assert.equal(rounded.polys.filter(q=>q.pts.length===4).length,4);assert(rounded.polys.filter(q=>q.pts.length>=28).length>=8);assert.deepEqual(C.importDiscipline(s,work,{cctv:allowed}).state.disciplines.cctv.markers,work.markers);assert.throws(()=>C.importDiscipline(s,{...work,markers:[{...route,pts:[[5,5],[101,5]]}]},{cctv:allowed}));console.log('CCTV native geometry contract passed');

const cam=V.defaults({id:3,page:1,type:'cam',x:50,y:50,rot:0},{});
const handle=V.handles(cam,10).find(h=>h.kind==='direction');assert.equal(handle.x,50);assert.equal(handle.y,29);
const adjusted=V.adjustHandle(cam,10,-1,'direction',80,50);assert.equal(adjusted.rot,90);assert.equal(adjusted.coverageSize,cam.coverageSize);assert.equal(adjusted.fov,cam.fov);
const reach=V.handles(cam,10).find(h=>h.kind==='reach');const farther=V.adjustHandle(cam,10,-1,'reach',reach.x+20,50+2*(reach.y-50));assert.equal(farther.rot,cam.rot);assert.equal(farther.coverageSize,8.4);assert.equal(farther.fov,cam.fov);
const view=V.adjustHandle(cam,10,-1,'angle',60,40);assert.equal(view.fov,90);assert.equal(view.rot,cam.rot);assert.equal(view.coverageSize,cam.coverageSize);
const extended={...cam,extraOn:true,viewBorder:false};assert.equal(V.coverage(extended,10,{}).polys.length,2);assert(V.coverage(extended,10,{}).polys.every(p=>p.stroke===null));
assert(V.coverage({...cam,viewFill:false},10,{}).polys.every(p=>p.fill===null));
const hp=V.handles(pole,10);assert.equal(hp.length,9);const poleDir=hp.find(h=>h.index===0&&h.kind==='direction');const turned=V.adjustHandle(pole,10,0,'direction',poleDir.ox,poleDir.oy-50);assert.equal(turned.heads[0].reach,pole.heads[0].reach);assert.equal(turned.heads[0].fov,pole.heads[0].fov);assert.notEqual(turned.heads[0].aimOffset,pole.heads[0].aimOffset);assert.deepEqual(turned.heads.slice(1),pole.heads.slice(1));
const lidar=V.defaults({id:4,type:'lidar',x:50,y:50,rot:0},{});const lr=V.handles(lidar,10).find(h=>h.kind==='reach');const ll=V.adjustHandle(lidar,10,-1,'reach',lr.x,50+2*(lr.y-50));assert.equal(ll.length,36);assert.equal(ll.rot,0);assert.equal(V.adjustHandle(lidar,10,-1,'direction',100,50).length,18);
const fish=V.defaults({id:5,type:'fish',x:50,y:50,rot:0},{});assert.deepEqual(V.handles(fish,10).map(h=>h.kind),['reach']);

const icon=V.iconParts(V.config.devices.find(q=>q.key==='omnitrax'),0,0,20);
assert(icon.polys.some(p=>p.fill==='#2563eb'));assert(icon.polys.some(p=>p.fill==='#ef4444'));
const moved=V.routeVertex(route,1,65,20,{width:100,height:100});assert.deepEqual(moved.pts,[[5,5],[65,20],[80,80]]);assert.deepEqual(route.pts,[[5,5],[80,5],[80,80]]);assert(V.route(moved).pts.every((q,i,a)=>!i||q[0]===a[i-1][0]||q[1]===a[i-1][1]));
assert.deepEqual(V.routeVertex(route,0,-5,110,{width:100,height:100}).pts[0],[0,100]);
