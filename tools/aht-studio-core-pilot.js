/* Pure pilot data contract. No production editor changes. */
(function(root){
'use strict';
const TAGS={lighting:'KP-PIR',devices:'Device Locations',shades:'Shades',access:'Access',cctv:'CCTV',wifi:'AHT Wi-Fi Heat Map'};
const markupTypes=['addmark','rmmark','relocate','arrow_note','area'];
const clone=x=>JSON.parse(JSON.stringify(x));
const validDiscipline=d=>Object.hasOwn(TAGS,d);
const fresh=()=>({schema:'aht-studio-pilot-v1',source:null,active:'lighting',page:1,key:{enabled:false,scale:1,corner:'bottom-right'},layers:{lighting:{visible:true,locked:false},devices:{visible:true,locked:false},shades:{visible:true,locked:false},access:{visible:true,locked:false},cctv:{visible:true,locked:false},wifi:{visible:true,locked:false}},disciplines:{lighting:{markers:[],settings:{inchesPerFt:.25,calPtsPerFt:null}},devices:{markers:[],settings:{inchesPerFt:.25,calPtsPerFt:null}},shades:{markers:[],settings:{inchesPerFt:.25,calPtsPerFt:null}},access:{markers:[],settings:{inchesPerFt:.25,calPtsPerFt:null,activeDoorId:null}},cctv:{markers:[],settings:{inchesPerFt:.25,calPtsPerFt:null,layoutMode:'initial'}},wifi:{markers:[],settings:{inchesPerFt:.125,showCoverage:true,opacity:.65,showPoles:true,showWalls:true,viewRadio:'combined'}}}});
function identity(source){if(!source||!source.pdfHash||!source.pageCount||!source.pageDimensions)throw Error('Open an identifiable source PDF first.');return {pdfName:source.pdfName,pdfHash:source.pdfHash,pageCount:source.pageCount,pageDimensions:clone(source.pageDimensions)};}
function validateSource(incoming,source){
 const a=identity(source),b=identity(incoming);
 if(a.pdfHash!==b.pdfHash||a.pageCount!==b.pageCount)throw Error('Source PDF differs. Open the exact original drawing.');
 for(let p=1;p<=a.pageCount;p++){const x=a.pageDimensions[p],y=b.pageDimensions[p];if(!x||!y||x.width!==y.width||x.height!==y.height||x.rotation!==y.rotation||JSON.stringify(x.view)!==JSON.stringify(y.view))throw Error('Page geometry differs: '+p);}
}
function validateMarkers(markers,source,allowed){
 if(!Array.isArray(markers))throw Error('Invalid markers.');
 const ids=new Set();if(markers.length>100000)throw Error('Marker limit exceeded.');for(const m of markers){if(!m||!Number.isSafeInteger(m.id)||m.id<1||ids.has(m.id)||!allowed.includes(m.type)&&!markupTypes.includes(m.type)||!Number.isFinite(m.x)||!Number.isFinite(m.y))throw Error('Unsupported or invalid marker. No data imported.');ids.add(m.id);const n=m.page??1;if(!Number.isSafeInteger(n)||n<1||n>source.pageCount)throw Error('Invalid page number.');if(m.size!=null&&(!Number.isFinite(m.size)||m.size<=0||m.size>50))throw Error('Invalid marker size.');const p=source.pageDimensions[n];if(markupTypes.includes(m.type)){const valid=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=p.width&&y>=0&&y<=p.height;if(['relocate','arrow_note','area'].includes(m.type)&&!valid(m.x2,m.y2))throw Error('Invalid markup endpoints.');if(m.extraTips!=null&&(!Array.isArray(m.extraTips)||m.extraTips.length>30||m.extraTips.some(q=>!Array.isArray(q)||!valid(q[0],q[1]))))throw Error('Invalid note arrows.');if(m.text!=null&&(typeof m.text!=='string'||m.text.length>2000))throw Error('Invalid markup text.');}if(!p||m.x<0||m.y<0||m.x>p.width||m.y>p.height)throw Error('Marker outside source page.');if(/^[rd]_/.test(m.type)&&(!Number.isFinite(m.x2)||!Number.isFinite(m.y2)||m.x2<0||m.y2<0||m.x2>p.width||m.y2>p.height||(m.x===m.x2&&m.y===m.y2)))throw Error('Invalid shade run endpoints.');if(m.type==='omnitrax'&&(!Array.isArray(m.pts)||m.pts.length<2||m.pts.length>10000||m.pts.some(q=>!Array.isArray(q)||q.length!==2||!q.every(Number.isFinite)||q[0]<0||q[1]<0||q[0]>p.width||q[1]>p.height)||m.x!==m.pts[0][0]||m.y!==m.pts[0][1]))throw Error('Invalid OmniTrax route.');if(m.type==='pole3'&&m.heads!=null&&(!Array.isArray(m.heads)||m.heads.length>100||m.heads.some(h=>!h||!['cam','ptz','lidar'].includes(h.kind)||['rel','tier','fov','reach','aimOffset'].some(k=>h[k]!=null&&!Number.isFinite(h[k])))))throw Error('Invalid pole heads.');if(m.type==='ap'&&(!['ceiling','wall','pole-omni','pole-directional'].includes(m.kind)||m.radii!=null&&(!Array.isArray(m.radii)||m.radii.length!==24||m.radii.some(x=>!Number.isFinite(x)||x<.06||x>2.5))))throw Error('Invalid Wi-Fi AP shape.');if(m.type==='wall'){const valid=q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)&&q[0]>=0&&q[1]>=0&&q[0]<=p.width&&q[1]<=p.height;if(!['line','rect','ellipse','polyline','polygon'].includes(m.shape||'line')||!valid([m.x2,m.y2])||(['polyline','polygon'].includes(m.shape)&&(!Array.isArray(m.points)||m.points.length<(m.shape==='polygon'?3:2)||m.points.length>10000||!m.points.every(valid))))throw Error('Invalid obstruction geometry.');}}
}
function validateAccess(markers,settings){const doors=new Map(markers.filter(m=>m.type==='opening').map(m=>[m.id,m]));const codes=new Set();for(const m of markers){if(m.type==='opening'){const c=String(m.doorCode||'').trim().toLowerCase();if(c&&codes.has(c))throw Error('Duplicate opening ID.');if(c)codes.add(c);if(m.doorRef!=null)throw Error('Opening cannot attach to another opening.');}else if(m.doorRef!=null&&!doors.has(m.doorRef))throw Error('Device references a missing opening.');}if(settings.activeDoorId!=null&&!doors.has(settings.activeDoorId))throw Error('Active opening is missing.');}
function exportDiscipline(state,d,allowed){
 if(!validDiscipline(d))throw Error('Unknown discipline');
 const part=state.disciplines[d];validateMarkers(part.markers,state.source,allowed);if(d==='access')validateAccess(part.markers,part.settings);
 if(d==='wifi'){const {inchesPerFt,...settings}=clone(part.settings),markers=clone(part.markers);return {...settings,...identity(state.source),tool:TAGS[d],version:5,page:state.page,scaleInch:inchesPerFt||.125,devices:markers.filter(m=>m.type==='ap'),walls:markers.filter(m=>m.type==='wall'),poles:markers.filter(m=>m.type==='pole3'),studioAnnotations:markers.filter(m=>markupTypes.includes(m.type)),nextId:nextId(markers)};}
 return {...clone(part.settings),...identity(state.source),tool:TAGS[d],version:d==='cctv'?7:1,page:state.page,markers:clone(part.markers)};
}
function importDiscipline(state,work,allowed){
 const d=Object.keys(TAGS).find(k=>TAGS[k]===work.tool);
 if(!d||work.version!==(d==='cctv'?7:d==='wifi'?5:1))throw Error('Unsupported discipline JSON.');
 validateSource(work,state.source);
 if(Object.values(work.pageRotations||{}).some(v=>Number(v)%360!==0))throw Error('Rotated Lighting/PIR work is not supported by this pilot.');
 if(d==='wifi'){if(!Array.isArray(work.devices)||!Array.isArray(work.walls)||work.poles!=null&&!Array.isArray(work.poles)||work.devices.some(m=>m.type!=='ap')||work.walls.some(m=>m.type!=='wall')||(work.poles||[]).some(m=>m.type!=='pole3'))throw Error('Invalid Wi-Fi collections.');const markers=[...work.devices,...work.walls,...(work.poles||[]),...(work.studioAnnotations||[])];validateMarkers(markers,state.source,allowed[d]);const settings=clone(work);for(const k of ['tool','version','pdfName','pdfHash','pageCount','pageDimensions','page','devices','walls','poles','nextId','scaleInch','studioAnnotations'])delete settings[k];settings.inchesPerFt=Number(work.scaleInch)||.125;const next=clone(state);next.disciplines[d]={markers:clone(markers),settings};return {state:next,discipline:d};}
 validateMarkers(work.markers,state.source,allowed[d]);
 if(d==='access')validateAccess(work.markers,work);
 const settings=clone(work);for(const k of ['tool','version','pdfName','pdfHash','pageCount','pageDimensions','markers','page'])delete settings[k];
 const next=clone(state);next.disciplines[d]={markers:clone(work.markers),settings};return {state:next,discipline:d};
}
function importMaster(state,work,allowed){
 if(work.schema!=='aht-studio-pilot-v1')throw Error('Unknown master format.');
 validateSource(work.source,state.source);const next=clone(work);next.source=clone(state.source);next.key={enabled:work.key?.enabled===true,scale:Math.max(.3,Math.min(3,Number(work.key?.scale)||1)),corner:['top-left','top-right','bottom-left','bottom-right','custom'].includes(work.key?.corner)?work.key.corner:'bottom-right',positions:Object.fromEntries(Object.entries(work.key?.positions||{}).filter(([p,v])=>Number.isInteger(+p)&&+p>=1&&+p<=state.source.pageCount&&v&&Number.isFinite(v.x)&&Number.isFinite(v.y)).map(([p,v])=>[p,{x:Math.max(0,Math.min(1,v.x)),y:Math.max(0,Math.min(1,v.y))}]))};
 if(!work.key?.positions)delete next.key.positions;
 if(!validDiscipline(next.active)||!Number.isInteger(next.page)||next.page<1||next.page>state.source.pageCount)throw Error('Invalid master state.');
 for(const d of ['shades','access','cctv','wifi'])if(!next.disciplines?.[d]&&!next.layers?.[d]){const defaults=fresh();next.disciplines[d]=defaults.disciplines[d];next.layers[d]=defaults.layers[d];}
 for(const d of Object.keys(TAGS)){const part=next.disciplines?.[d];if(!part||!part.settings||!next.layers?.[d]||typeof next.layers[d].visible!=='boolean'||typeof next.layers[d].locked!=='boolean')throw Error('Incomplete master state.');validateMarkers(part.markers,next.source,allowed[d]||[]);if(d==='access')validateAccess(part.markers,part.settings);if(Object.values(part.settings.pageRotations||{}).some(v=>Number(v)%360!==0))throw Error('Rotated work unsupported.');}
 return next;
}
const nextId=markers=>markers.reduce((max,m)=>Math.max(max,m.id),0)+1;
root.StudioCore={TAGS,markupTypes,clone,fresh,identity,validateSource,validateMarkers,exportDiscipline,importDiscipline,importMaster,nextId};
})(typeof window!=='undefined'?window:globalThis);
