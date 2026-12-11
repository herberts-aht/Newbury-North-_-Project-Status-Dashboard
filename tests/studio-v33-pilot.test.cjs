const assert=require('node:assert/strict');
global.window=global;
for(const name of ['markup','core','edit'])require('../tools/aht-studio-'+name+'-pilot.js');
const M=StudioMarkup,C=StudioCore,E=StudioEdit,vp={width:600,height:800};
for(const type of ['tv','kp4','cam','opening','wall','arrow_note']){
 const m={id:1,page:1,type,x:150,y:200,make:'AHT',model:'Demo'};
 m.studioNote=M.newAttached(m,vp);m.studioNote.text='INSTALL HERE';m.studioNote.color='#123456';
 const p=M.attachedGeometry(m,vp);assert.equal(p.texts[0].s,'INSTALL HERE');assert.equal(p.texts[0].color,'#123456');assert(p.polys.length>1);
 const shifted={...m,studioNote:M.adjustAttached(m,p.label,'attached-note',-20,30,vp)};const g=M.attachedGeometry(shifted,vp);assert.equal(g.label.x,p.label.x-20);assert.equal(g.label.y,p.label.y+30);assert.equal(shifted.x,m.x);assert.equal(shifted.y,m.y);
 const resized={...shifted,studioNote:M.adjustAttached(shifted,g.label,'attached-note-resize',20,20,vp)};const r=M.attachedGeometry(resized,vp);assert(r.texts[0].size>g.texts[0].size);assert.equal(r.label.x,g.label.x);
 const moved=E.translate(m,30,25,vp);const movedGeom=M.attachedGeometry(moved,vp);assert.equal(movedGeom.label.x,p.label.x+30);assert.equal(movedGeom.label.y,p.label.y+25);
 assert.equal(M.attachedGeometry({...m,studioNote:{...m.studioNote,arrow:false}},vp).polys.length,1);assert.equal(M.attachedGeometry({...m,studioNote:{...m.studioNote,visible:false}},vp).polys.length,0);
 assert.equal(M.equipmentHover(m),'Manufacturer: AHT\nModel: Demo');
}
const state=C.fresh();state.source={pdfName:'test.pdf',pdfHash:'hash',pageCount:1,pageDimensions:{1:{...vp,rotation:0,view:[0,0,600,800]}}};const m={id:1,type:'tv',page:1,x:150,y:200};m.studioNote=M.newAttached(m,vp);state.disciplines.devices.markers=[m];state.showAttachedNotes=false;
const allowed={lighting:[],devices:['tv'],shades:[],access:[],cctv:[],wifi:[]};
const round=C.importMaster(state,state,allowed);assert.equal(round.showAttachedNotes,false);assert.deepEqual(round.disciplines.devices.markers[0].studioNote,m.studioNote);
const work=C.exportDiscipline(state,'devices',['tv']);assert.deepEqual(C.importDiscipline(state,work,allowed).state.disciplines.devices.markers[0].studioNote,m.studioNote);
assert.throws(()=>C.validateMarkers([{...m,studioNote:{...m.studioNote,fs:Infinity}}],state.source,['tv']),/Invalid attached note/);
console.log('V0.33 attached note geometry, relative movement, visibility, metadata and JSON passed');
